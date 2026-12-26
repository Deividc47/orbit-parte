import { copyFile, mkdir } from 'node:fs/promises'
import { dirname,join } from 'node:path'
export async function prepare(out){
  for (const file of 'web/logic.mjs src/parts.mjs src/rules.mjs src/extract.mjs'.split(' ')) {
    const destination=join(out,file)
    await mkdir(dirname(destination),{recursive:true})
    await copyFile(file,destination)
  }
}
