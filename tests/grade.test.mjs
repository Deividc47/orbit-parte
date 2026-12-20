import test from 'node:test'
import assert from 'node:assert/strict'
import { grade, compare } from '../scripts/grade.mjs'
const key = {},
  rows = []
const values = ['Split', 'Gotea', 'Falta volver']
const note = values.join('. ')
const fields = Object.fromEntries(
  ['equipo', 'incidencia', 'pendiente'].map((k, i) => {
    const text = values[i],
      start = note.indexOf(text)
    return [k, { text, start, end: start + text.length }]
  }),
)
for (let i = 1; i <= 25; i++) {
  const id = 'P' + String(i).padStart(2, '0')
  key[id] = Object.fromEntries(
    Object.entries(fields).map(([k, { start, text }]) => [k, { start, text }]),
  )
  for (const round of [1, 2])
    rows.push({ id, note, round, ms: 1, result: { state: 'borrador', fields } })
}
test('umbral por vuelta, p95, bloqueos y caso alterado', () => {
  const r = structuredClone(rows)
  for (const i of [0, 2, 4]) r[i].result = { state: 'revision' }
  assert.equal(grade(r, key).passes, true)
  for (const i of [1, 3, 5]) r[i].ms = 8001
  assert.equal(grade(r, key).passes, false)
  r[5].ms = 8000
  assert.equal(grade(r, key).passes, true)
  r[6].result = { state: 'revision' }
  const g = grade(r, key)
  assert.equal(g.passes, false)
  assert.equal(g.rounds[0].hits, 21)
  assert.equal(g.rounds[0].falseBlocks, 4)
  assert.equal(compare(g, grade(rows, key)).wins.length, 4)
  assert.throws(() => grade(r.slice(1), key))
  const wrong = structuredClone(rows)
  wrong[0].result.fields.equipo.text = 'Texto inventado'
  assert.equal(grade(wrong, key).critical, true)
  assert.equal(
    grade(
      rows.map((x) => ({ ...x, result: { state: 'revision' } })),
      key,
    ).usdPerHit,
    null,
  )
})
test('una segunda vuelta duplicada o una avería invalidan la evidencia', () => {
  const r = structuredClone(rows)
  r[0].round = 2
  assert.throws(() => grade(r, key))
  const bad = structuredClone(rows)
  bad[0].result = { state: 'no_disponible' }
  assert.throws(() => grade(bad, key))
})

test('un índice compartido entre campos invalida la procedencia', () => {
  const r = structuredClone(rows)
  r[0].result.fields.pendiente = r[0].result.fields.equipo
  assert.equal(grade(r, key).critical, true)
})
