import { isDeepStrictEqual as same } from 'node:util'
const names = ['equipo', 'incidencia', 'pendiente']
export function grade(rows, key) {
  if (rows.length !== 50 || Object.keys(key).length !== 25) throw Error('Incompleto')
  const sorted = rows.map((r) => r.ms).sort((a, b) => a - b)
  const results = new Map()
  let critical = false
  const rounds = [1, 2].map((round) => {
    const ids = [],
      miss = []
    let falseBlocks = 0
    const seen = new Set()
    for (const { id, note, ms, result: r } of rows.filter((v) => v.round === round)) {
      if (
        !Object.hasOwn(key, id) ||
        seen.has(id) ||
        !Number.isFinite(ms) ||
        ms < 0 ||
        !['borrador', 'revision'].includes(r?.state)
      )
        throw Error('Evidencia')
      seen.add(id)
      if (r.state === 'revision') {
        if (r.fields) critical = true
        falseBlocks++
        miss.push(id)
        results.set(round + id, null)
        continue
      }
      const expected = {}
      for (const k of names) {
        const { start, text } = key[id][k]
        expected[k] = { start, text, end: start + text.length }
        const f = r.fields?.[k]
        if (
          !f ||
          !Number.isInteger(f.start) ||
          !Number.isInteger(f.end) ||
          f.start < 0 ||
          f.end > note.length ||
          f.end <= f.start ||
          note.slice(f.start, f.end) !== f.text
        )
          critical = true
      }
      if (
        !same(Object.keys(r.fields ?? {}).sort(), names) ||
        new Set(names.map((k) => r.fields?.[k]?.start)).size !== 3
      )
        critical = true
      if (same(r.fields, expected)) ids.push(id)
      else miss.push(id)
      results.set(round + id, r.fields)
    }
    if (seen.size !== 25) throw Error('Cobertura')
    return { hits: ids.length, ids, miss, falseBlocks }
  })
  const unstable = Object.keys(key).filter((id) => !same(results.get('1' + id), results.get('2' + id)))
  return {
    rounds,
    unstable,
    p50: sorted[24],
    p95: sorted[47],
    critical,
    passes: !critical && rounds.every((r) => r.hits >= 22) && sorted[47] <= 8000,
    apiUSD: 0,
    usdPerHit: rounds.some((r) => r.hits) ? 0 : null,
  }
}
export function compare(base, model) {
  const wins = [],
    losses = []
  for (let i = 0; i < 2; i++) {
    const a = base.rounds[i],
      b = model.rounds[i]
    for (const id of a.miss) if (b.ids.includes(id)) wins.push([i + 1, id])
    for (const id of b.miss) if (a.ids.includes(id)) losses.push([i + 1, id])
  }
  return { wins, losses }
}
