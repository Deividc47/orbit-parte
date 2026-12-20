import { performance } from 'node:perf_hooks'
import { cpus, totalmem, platform, arch, release } from 'node:os'
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { reserve } from './reserve.mjs'
import { doubts } from '../eval/doubts.mjs'
import { extract } from '../src/extract.mjs'
import { launch } from '../src/child.mjs'
import { artifact } from '../src/weights.mjs'
import { grade, compare } from './grade.mjs'
const mode = process.argv[2]
const real = mode === 'real'
const output = real ? 'runs/real.json' : 'runs/base.json'
let child
async function run() {
  if (!['base', 'real'].includes(mode)) throw Error()
  mkdirSync('runs', { recursive: true })
  rmSync(output, { force: true })
  const { notes, key, stamp } = reserve()
  const methods = real ? ['reglas', 'modelo'] : ['reglas']
  const rows = { reglas: [], modelo: [] }
  const report = {
    mode,
    stamp,
    commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    node: process.version,
    os: [platform(), release(), arch()],
    cpu: cpus()[0].model,
    ramBytes: totalmem(),
    model: real ? artifact : null,
    engine: real ? '3.22.4' : null,
    network: 'sin verificar',
    controls: {},
    unit: 'ms',
  }
  if (real) {
    const start = performance.now()
    child = await launch()
    report.loadMs = performance.now() - start
    report.backend = child.backend
    report.gpuLayers = child.gpuLayers
    const warm = performance.now()
    const r = await extract('Consola. No enciende. Queda volver.', 'modelo', child.ask)
    if (r.state === 'no_disponible') throw Error()
    if (child.calls !== 1) throw Error('Falta calentamiento')
    report.warmState = r.state
    report.firstMs = performance.now() - warm
    report.coldMs = performance.now() - start
  }
  const skipped = []
  for (const round of [1, 2]) {
    const order = round === 1 ? notes : [...notes].reverse()
    for (const { id, note } of order) {
      for (const method of round === 1 ? methods : [...methods].reverse()) {
        const callsBefore = child?.calls
        const t = performance.now()
        const result = await extract(note, method, child?.ask)
        const ms = performance.now() - t
        if (result.state === 'no_disponible') throw Error()
        if (method === 'modelo' && child.calls !== callsBefore + 1) skipped.push([round, id])
        rows[method].push({ id, round, note, result, ms })
      }
    }
  }
  if (real) {
    report.skipped = skipped
    report.inferences = child.calls - 1
  }
  let critical = false
  for (const method of methods) {
    const stats = grade(rows[method], key)
    report[method] = stats
    stats.samples = rows[method].map(({ round, id, ms }) => ({ round, id, ms }))
    const bad = []
    for (const [i, note] of doubts.entries()) {
      const r = await extract(note, method, child?.ask)
      if (r.state === 'no_disponible') throw Error()
      if (r.state !== 'revision') bad.push(i + 1)
    }
    report.controls[method] = { tested: doubts.length, bad }
    critical ||= stats.critical || bad.length > 0
  }
  report.runnerPeakKiB = process.resourceUsage().maxRSS
  if (real) report.enginePeakKiB = child.peakKiB
  if (real) report.diff = compare(report.reglas, report.modelo)
  if (child?.diagnostic) critical = true
  const missing = real && (skipped.length > 0 || report.inferences !== 50 || !(report.enginePeakKiB > 0))
  const code = critical ? 1 : missing ? 2 : real && !report.modelo.passes ? 1 : 0
  report.code = code
  report.scope = real ? 'calidad, tiempos y memoria, falta acreditar red' : 'referencia de reglas'
  writeFileSync(output, JSON.stringify(report, null, 2))
  console.log(mode, code, output)
  return code
}
try {
  process.exitCode = await run()
} catch (error) {
  process.exitCode = child?.diagnostic || error.code === 'ENGINE_KILLED' ? 1 : 2
  console.error('No se pudo validar la ejecución')
} finally {
  child?.close()
}
