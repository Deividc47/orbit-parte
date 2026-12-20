import test from 'node:test'
import assert from 'node:assert/strict'
import { assign } from '../src/engine.mjs'
import { launch } from '../src/child.mjs'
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

test('elige índices únicos y descarta trabajo ya realizado y casos sin evidencia', () => {
  const note = ['Queda medir', 'Consola', 'No enfría', 'Ajusté las conexiones']
  const votes = [
    [0, 0.38, 0.31, 0.31],
    [0.99, 0.01, 0, 0],
    [0, 0.99, 0.01, 0],
    [0, 0, 0.98, 0.02],
  ]
  assert.deepEqual(assign(note, votes), { equipo: 2, incidencia: 3, pendiente: 1 })
  assert.equal(assign(note.slice(1), votes.slice(1)), null)
  assert.equal(assign(note, votes.slice(1)), null)
  assert.equal(assign(note, [votes[0], votes[1], votes[2], []]), null)
  assert.equal(assign(note, [votes[0], votes[1], votes[2], [1, NaN, 0, 0]]), null)
  assert.equal(
    assign(['Split', 'Gotea', 'Visita del lunes'], [votes[1], votes[2], [0.01, 0.01, 0.01, 0.97]]),
    null,
  )
  assert.equal(
    assign(['Split', 'Gotea', 'Revisar', 'Cotizar'], [votes[1], votes[2], votes[3], votes[3]]),
    null,
  )
})

test('se distingue una terminación externa del cierre voluntario', async (t) => {
  const child = await launch(new URL('./fake.mjs', import.meta.url))
  t.after(() => child.close())
  await assert.rejects(child.ask(['terminar']), { code: 'ENGINE_KILLED' })
  assert.ok(child.failed)
})
