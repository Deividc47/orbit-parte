import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { verified } from '../src/weights.mjs'
test('archivo ausente, correcto y corrupto del mismo tamaño', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'parte-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const path = join(dir, 'peso')
  const spec = { size: 3, hash: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad' }
  assert.equal(await verified(path, spec), false)
  await writeFile(path, 'abc')
  assert.equal(await verified(path, spec), true)
  await writeFile(path, 'abd')
  assert.equal(await verified(path, spec), false)
})
