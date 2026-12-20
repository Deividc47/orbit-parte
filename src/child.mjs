import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
export async function launch(file = new URL('../scripts/worker.mjs', import.meta.url), limit = 30000) {
  const p = spawn(process.execPath, [fileURLToPath(file)], { stdio: ['pipe', 'pipe', 'pipe'] })
  const lines = createInterface({ input: p.stdout })[Symbol.asyncIterator]()
  let peak = 0,
    calls = 0,
    busy = false,
    dead = false,
    diagnostic = false
  const close = () => {
    if (!dead) {
      dead = true
      p.kill('SIGKILL')
    }
  }
  p.on('error', close)
  p.stdin.on('error', close)
  p.stderr.on('data', () => {
    diagnostic = true
    close()
  })
  p.on('close', () => {
    dead = true
  })
  async function next(ms) {
    let timer
    try {
      const row = await Promise.race([
        lines.next(),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(Error('Tiempo')), ms)
        }),
      ])
      if (row.done || dead || row.value.length > 2048) throw Error('Canal')
      return JSON.parse(row.value)
    } catch {
      close()
      throw Error('Motor no disponible')
    } finally {
      clearTimeout(timer)
    }
  }
  const hello = await next(120000)
  if (hello?.ready !== true) {
    close()
    throw Error('Inicio')
  }
  async function ask(parts) {
    if (dead || busy) throw Error('Ocupado')
    busy = true
    try {
      p.stdin.write(JSON.stringify(parts) + '\n')
      const r = await next(limit)
      if (
        !r ||
        Object.keys(r).sort().join() !== 'peakKiB,plan' ||
        !Number.isFinite(r.peakKiB) ||
        r.peakKiB <= 0
      ) {
        close()
        throw Error('Contrato')
      }
      peak = Math.max(peak, r.peakKiB ?? 0)
      calls++
      return r.plan
    } finally {
      busy = false
    }
  }
  return {
    ask,
    close,
    backend: hello.backend,
    gpuLayers: hello.gpuLayers,
    pid: p.pid,
    get peakKiB() {
      return peak
    },
    get calls() {
      return calls
    },
    get failed() {
      return dead
    },
    get diagnostic() {
      return diagnostic
    },
  }
}
