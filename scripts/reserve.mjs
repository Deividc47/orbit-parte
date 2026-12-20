import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
export function reserve(read = (f) => readFileSync(f, 'utf8')) {
  const names = ['eval/notes.json', 'eval/key.json']
  const data = names.map((f) => read(f))
  const stamp = data
    .map((s, i) => createHash('sha256').update(s).digest('hex') + '  ' + names[i])
    .join('\n')
  if (stamp !== read('eval/manifest.sha256').trim()) throw Error('Integridad')
  const [notes, key] = data.map((x) => JSON.parse(x))
  if (
    !Array.isArray(notes) ||
    notes.length !== 25 ||
    new Set(notes.map((x) => x.id)).size !== 25 ||
    new Set(notes.map((x) => x.note.trim().toLowerCase())).size !== 25 ||
    Object.keys(key).length !== 25
  )
    throw Error('Muestra incompleta')
  for (const { id, note } of notes) {
    const k = key[id]
    if (
      !/^P(0[1-9]|1[0-9]|2[0-5])$/.test(id) ||
      !note.trim() ||
      note.length > 1200 ||
      !k ||
      Object.keys(k).sort().join() !== 'equipo,incidencia,pendiente'
    )
      throw Error('Caso inválido')
    const parts = Object.values(k)
    for (const p of parts) {
      if (
        !Number.isInteger(p.start) ||
        p.start < 0 ||
        typeof p.text !== 'string' ||
        !p.text.trim() ||
        note.slice(p.start, p.start + p.text.length) !== p.text
      )
        throw Error('Cita inválida')
    }
    parts.sort((a, b) => a.start - b.start)
    if (parts.slice(1).some((p, i) => parts[i].start + parts[i].text.length > p.start))
      throw Error('Citas solapadas')
  }
  return { notes, key, stamp }
}
