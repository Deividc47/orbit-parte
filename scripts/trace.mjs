import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const ip = /\b(?:connect|sendto|sendmsg|sendmmsg)\([^\n]*\bAF_INET6?\b/
export function inspect(control, trace, r) {
  if (!ip.test(control)) return 2
  if (ip.test(trace) || r?.code === 1) return 1
  if (
    !trace.includes('exited with 0') ||
    r?.mode !== 'real' ||
    r.code !== 0 ||
    r.inferences !== 50 ||
    !(r.enginePeakKiB > 0)
  )
    return 2
  return 0
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [c, t] = process.argv.slice(2).map((f) => readFileSync(f, 'utf8'))
    const r = JSON.parse(readFileSync('runs/real.json', 'utf8'))
    const code = inspect(c, t, r)
    const summary = {
      commit: r.commit,
      stamp: r.stamp,
      code,
      control: ip.test(c),
      ipAttempt: ip.test(t),
      backend: r.backend,
      scope: 'motor y evaluación aislados en Linux',
    }
    writeFileSync('runs/offline.json', JSON.stringify(summary, null, 2))
    process.exitCode = code
  } catch {
    process.exitCode = 2
  }
}
