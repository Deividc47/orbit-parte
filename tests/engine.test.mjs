import test from 'node:test'
import assert from 'node:assert/strict'
import { parseAnswer } from '../src/engine.mjs'
import { launch } from '../src/child.mjs'
test('una truncación nunca produce un borrador', () => {
  const responseText = '{"equipo":1,"incidencia":2,"pendiente":null}'
  assert.deepEqual(parseAnswer({ responseText, stopReason: 'eogToken' }), JSON.parse(responseText))
  assert.equal(parseAnswer({ responseText, stopReason: 'maxTokens' }), null)
  assert.equal(parseAnswer({ responseText: 'inventado', stopReason: 'eogToken' }), null)
})
test('una sola solicitud activa, cierre y límite de tiempo', async (t) => {
  const file = new URL('./fake.mjs', import.meta.url)
  const c = await launch(file, 500)
  t.after(() => c.close())
  assert.equal(c.backend, 'test')
  assert.equal(c.gpuLayers, 0)
  const a = c.ask(['unidad'])
  await assert.rejects(c.ask(['otra']))
  assert.equal((await a).equipo, 1)
  await assert.rejects(c.ask(['espera']))
  await assert.rejects(c.ask(['otra']))
})

test('las selecciones del motor solo se traducen si corresponden a una única línea', async () => {
  const { toPlan } = await import('../src/engine.mjs')
  const lines = ['Gotea', 'Consola', 'Ver drenaje']
  const selected = { equipo: lines[1], incidencia: lines[0], pendiente: lines[2] }
  assert.deepEqual(toPlan(lines, selected), { equipo: 2, incidencia: 1, pendiente: 3 })
  assert.equal(toPlan([...lines, 'Gotea'], selected).incidencia, null)
  assert.equal(toPlan(lines, { ...selected, pendiente: 'Invento' }).pendiente, null)
  assert.equal(toPlan(lines, { ...selected, extra: true }), null)
  assert.equal(toPlan(lines, null), null)
})
