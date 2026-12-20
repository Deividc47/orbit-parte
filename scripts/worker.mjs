import { createInterface } from 'node:readline'
import { engine } from '../src/engine.mjs'
const send = (obj) => process.stdout.write(JSON.stringify(obj) + '\n')
try {
  const ask = await engine()
  send({ ready: true, backend: ask.backend, gpuLayers: ask.gpuLayers })
  for await (const line of createInterface({ input: process.stdin })) {
    const plan = await ask(JSON.parse(line))
    send({ plan, peakKiB: process.resourceUsage().maxRSS })
  }
} catch {
  process.exitCode = 2
}
