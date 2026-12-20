import test from 'node:test'
import assert from 'node:assert/strict'
import { profile } from '../src/profile.mjs'
test('perfil v1 cerrado', () => {
  const p = { schema: 1, company: 'norte', modules: ['parte'] }
  assert.equal(profile('norte').enabled, true)
  assert.equal(profile('sur').enabled, true)
  assert.equal(profile('este').enabled, false)
  assert.equal(profile({ ...p, modules: [] }).enabled, false)
  for (const x of [
    null,
    'otra',
    { ...p, schema: 2 },
    { ...p, extra: true },
    { ...p, modules: ['parte', 'parte'] },
    { ...p, modules: ['otro'] },
  ])
    assert.throws(() => profile(x))
})
