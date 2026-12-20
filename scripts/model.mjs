import { mkdir, rename, rm } from 'node:fs/promises'
import { createWriteStream } from 'node:fs'
import { dirname } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { artifact as a, path, verified } from '../src/weights.mjs'
async function prepare() {
  if (await verified()) return
  await mkdir(dirname(path), { recursive: true })
  const tmp = path + '.' + process.pid + '.part'
  try {
    const url =
      'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/' + a.revision + '/' + a.name
    const res = await fetch(url, { signal: AbortSignal.timeout(1800000) })
    if (!res.ok || !res.body) throw Error()
    let size = 0
    await pipeline(
      res.body,
      async function* (stream) {
        for await (const chunk of stream) {
          size += chunk.length
          if (size > a.size) throw Error()
          yield chunk
        }
      },
      createWriteStream(tmp, { flags: 'wx' }),
    )
    if (!(await verified(tmp))) throw Error()
    await rename(tmp, path)
  } finally {
    await rm(tmp, { force: true })
  }
}
try {
  await prepare()
  console.log('Pesos verificados', a.revision)
} catch {
  console.error('Preparación incompleta')
  process.exitCode = 2
}
