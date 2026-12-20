import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { reserve } from '../scripts/reserve.mjs'
test('muestra reservada y alteración de un byte', () => {
  const { notes, key } = reserve()
  assert.equal(notes.length, 25)
  assert.equal(Object.keys(key).length, 25)
  assert.throws(() =>
    reserve((file) => readFileSync(file, 'utf8') + (file.endsWith('.json') ? ' ' : '')),
  )
})
