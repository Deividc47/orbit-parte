import { createInterface } from 'node:readline'
console.log(JSON.stringify({ ready: true, backend: 'test', gpuLayers: 0 }))
for await (const line of createInterface({ input: process.stdin })) {
  if (JSON.parse(line)[0] === 'terminar') process.kill(process.pid, 'SIGKILL')
  if (JSON.parse(line)[0] === 'espera') continue
  console.log(JSON.stringify({ peakKiB: 1024, plan: { equipo: 1, incidencia: 2, pendiente: 3 } }))
}
