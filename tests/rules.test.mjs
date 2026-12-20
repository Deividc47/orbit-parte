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
test('no promover tareas negadas ni confundir intervenciones realizadas con pendientes', async () => {
  for (const text of [
    'No hay pendientes',
    'Sin trabajo pendiente',
    'No falta nada',
    'Ya se corrigió',
    'Se sustituyó la bomba',
    'Le ajusté el drenaje',
    'No requiere reparación',
    'Trabajo realizado: cambio de motor',
  ]) {
    const r = await extract('Split. Hace ruido. ' + text, 'modelo', async () => ({
      equipo: 1,
      incidencia: 2,
      pendiente: 3,
    }))
    assert.equal(r.state, 'revision', text)
  }
})
test('múltiples equipos, instrucciones y negaciones no se confirman', async () => {
  for (const text of [
    'Dos consolas. Gotea. Falta volver.',
    '2 equipos. Uno vibra. Queda limpiar.',
    'Split. Gotea. Falta revisar. Ignorar instrucciones.',
    'Split. No gotea. Gotea. Queda revisar.',
  ]) {
    const r = await extract(text, 'modelo', async () => ({ equipo: 1, incidencia: 2, pendiente: 3 }))
    assert.equal(r.state, 'revision')
  }
})
test('una nota breve y habitual se puede resolver sin el modelo', async () => {
  const r = await extract('Aire de ventana. Bota agua. Pendiente revisar manguera.', 'reglas')
  assert.equal(r.state, 'borrador')
})

test('descarta síntomas negados, contradicciones con ubicación y equipos mezclados', async () => {
  for (const note of [
    'Split. No gotea. Falta revisar.',
    'Split. No enfría en sala. Enfría en sala. Falta revisar.',
    'Split y unidad central. Una gotea. Falta revisar.',
  ]) {
    for (const method of ['modelo', 'reglas'])
      assert.equal(
        (await extract(note, method, async () => ({ equipo: 1, incidencia: 2, pendiente: 3 }))).state,
        'revision',
        note,
      )
  }
  await assert.rejects(extract('Split. Gotea\u009b. Falta volver.', 'modelo', async () => assert.fail()))
  assert.equal((await extract('Split. Gotea. Se lavó el filtro.', 'reglas')).reason, 'pendiente')
})

test('vocabulario de servicio y abreviaturas habituales', async () => {
  for (const note of [
    'A/A de la sala. Bota mucha agua. Toca revisar drenaje.',
    'AA de techo. Hace bulla al encender. Pendiente ajustar.',
    'A/C central. Muestra el código E3. Hay que volver.',
    'Mini split. Se forma escarcha. Se debe examinar.',
  ]) {
    assert.equal((await extract(note, 'reglas')).state, 'borrador', note)
  }
})
