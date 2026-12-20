import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync, rmSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const profile = '(version 1)(allow default)(deny network* (with send-signal SIGKILL))'
function isolated(...args) {
  const { status, signal } = spawnSync(
    '/usr/bin/sandbox-exec',
    ['-p', profile, process.execPath, ...args],
    { stdio: 'inherit' },
  )
  return { status, signal }
}
function confirmed(controls) {
  return (
    controls.length === 4 &&
    controls[0].status === 0 &&
    controls.slice(1).every((c) => c.signal === 'SIGKILL')
  )
}
export function macCheck(controls, run, r) {
  if (!confirmed(controls)) return 2
  if (run.signal === 'SIGKILL' || (run.status === 1 && !r)) return 1
  if (r?.mode !== 'real' || r.inferences !== 50 || !(r.enginePeakKiB > 0) || run.status !== r.code)
    return 2
  return [0, 1].includes(r.code) ? r.code : 2
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    rmSync('runs/real.json', { force: true })
    const tcp = "require('node:net').connect(9,'127.0.0.1').on('error',()=>{})"
    const udp =
      "const s=require('node:dgram').createSocket('udp4');s.send(Buffer.from('test'),9,'127.0.0.1',()=>s.close())"
    // Reproduce the signal only when the child was killed by the inherited policy.
    const child =
      "const r=require('node:child_process').spawnSync(process.execPath,['-e'," +
      JSON.stringify(tcp) +
      "]);if(r.signal==='SIGKILL')process.kill(process.pid,'SIGKILL')"
    const controls = ['process.exit(0)', tcp, udp, child].map((script) => isolated('-e', script))
    if (!confirmed(controls)) throw Error()
    const run = isolated('scripts/check.mjs', 'real')
    let r
    try {
      r = JSON.parse(readFileSync('runs/real.json', 'utf8'))
    } catch {
      r = null
    }
    const code = macCheck(controls, run, r)
    const summary = {
      code,
      commit: r?.commit,
      stamp: r?.stamp,
      backend: r?.backend,
      profile,
      isolatedRunComplete: r?.inferences === 50 && run.status === r.code && [0, 1].includes(r.code),
      controls,
      run,
      scope: 'Proceso de evaluación y descendientes en macOS. La interfaz se prueba por separado.',
    }
    writeFileSync('runs/offline.json', JSON.stringify(summary, null, 2))
    process.exitCode = code
  } catch {
    console.error('Aislamiento sin verificar')
    process.exitCode = 2
  }
}
