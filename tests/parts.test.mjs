import test from 'node:test'
import assert from 'node:assert/strict'
import { split, project } from '../src/parts.mjs'
test('citas literales y ocurrencia correcta', () => {
  const note = '🔧 Sala. Split 12,000 BTU. Gotea. Gotea. Falta revisar.'
  const p = split(note)
  const plan = { equipo: 2, incidencia: 4, pendiente: 5 }
  const r = project(p, plan)
  assert.equal(r.state, 'borrador')
  assert.equal(r.fields.equipo.text, 'Split 12,000 BTU')
  assert.equal(r.fields.incidencia.start, note.lastIndexOf('Gotea'))
  for (const f of Object.values(r.fields)) assert.equal(note.slice(f.start, f.end), f.text)
  for (const change of [
    { equipo: 0 },
    { pendiente: null },
    { pendiente: 88 },
    { pendiente: 4 },
    { equipo: '2' },
    { nota: 'inventada' },
    { incidencia: 1.5 },
  ])
    assert.equal(project(p, { ...plan, ...change }).state, 'revision')
})
test('límites antes del motor', () => {
  for (const x of [null, '  ', 'a'.repeat(1201), 'a\u0000b']) assert.throws(() => split(x))
  assert.equal(split('a'.repeat(1200)).length, 1)
  assert.equal(split('a.'.repeat(25)).length, 0)
})
test('no atribuir síntomas contradictorios', () => {
  const p = split('Consola. Gotea. No gotea. Queda volver.')
  assert.equal(project(p, { equipo: 1, incidencia: 2, pendiente: 4 }).state, 'revision')
})
