import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
export const artifact = {
  revision: '91cad51170dc346986eccefdc2dd33a9da36ead9',
  name: 'qwen2.5-1.5b-instruct-q4_k_m.gguf',
  size: 1117320736,
  hash: '6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e',
}
export const path = fileURLToPath(
  new URL('../.models/' + artifact.revision + '/' + artifact.name, import.meta.url),
)
export async function verified(file = path, spec = artifact) {
  try {
    if ((await stat(file)).size !== spec.size) return false
    const digest = createHash('sha256')
    for await (const chunk of createReadStream(file)) digest.update(chunk)
    return digest.digest('hex') === spec.hash
  } catch {
    return false
  }
}
