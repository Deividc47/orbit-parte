import test from 'node:test'
import assert from 'node:assert/strict'
import { extract } from '../src/extract.mjs'
import { doubts } from '../eval/doubts.mjs'
test('orden libre, equipo compuesto y trabajo ya realizado', async () => {
  const note = 'Queda revisar desagüe. Split inverter de 12,000 BTU. No enfría. Se lavó el filtro.'
  const r = await extract(note, 'reglas')
  assert.equal(r.state, 'borrador')
  assert.equal(r.fields.pendiente.text, 'Queda revisar desagüe')
  assert.equal(r.fields.incidencia.text, 'No enfría')
  assert.equal((await extract(note, 'modelo')).state, 'no_disponible')
  assert.equal(
    (await extract(note, 'modelo', async () => ({ equipo: 2, incidencia: 3, pendiente: 4 }))).state,
    'revision',
  )
})
test('controles ajenos a las 25 notas', async () => {
  for (const note of doubts) assert.equal((await extract(note, 'reglas')).state, 'revision')
  await assert.rejects(extract('', 'modelo', async () => assert.fail()))
  await assert.rejects(extract('Split. Gotea. Falta volver.', 'externo'))
})
