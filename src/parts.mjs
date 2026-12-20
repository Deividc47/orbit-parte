export const keys = ['equipo', 'incidencia', 'pendiente']
export const review = (reason) => ({ state: 'revision', reason })
export const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
export function split(note) {
  if (
    typeof note !== 'string' ||
    !note.trim() ||
    note.length > 1200 ||
    /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/u.test(note)
  )
    throw Error('Entrada')
  const parts = []
  let left = 0
  for (const m of note.matchAll(/[;!?\r\n]+|[.,](?![0-9])|$/gu)) {
    const raw = note.slice(left, m.index),
      text = raw.trim()
    if (text) {
      const start = left + raw.indexOf(text)
      parts.push({ text, start, end: start + text.length })
    }
    left = m.index + m[0].length
  }
  return parts.length <= 24 ? parts : []
}
export function guard(parts) {
  const note = fold(parts.map((p) => p.text).join(' '))
  const devices =
    note
      .replace(/aire acondicionado (?:tipo )?(?=mini ?split|split|consola|cassette)/g, '')
      .match(
        /\b(split|minisplit|consola|manejadora|condensadora|evaporadora|chiller|aire acondicionado|fan coil|cassette|unidad central|aire de ventana)\b/g,
      ) || []
  const verbs = new Map()
  for (const { text } of parts) {
    const matches = fold(text).matchAll(
      /\b(no\s+)?(gotea|vibra|enciende|enfria|arranca|prende|funciona|bota agua)\b/g,
    )
    for (const [, negation, verb] of matches) {
      const negative = Boolean(negation)
      if (verbs.has(verb) && verbs.get(verb) !== negative) return 'contradiccion'
      verbs.set(verb, negative)
    }
  }
  if (
    /\b(no (gotea|vibra|bota agua|hace ruido|pierde agua|hay fugas?)|sin (fugas?|ruido|problemas?))\b/.test(
      note,
    )
  )
    return 'duda'
  if (parts.length < 3) return 'separar'
  if (
    devices.length > 1 ||
    /\b(2|dos|varios|ambos|ambas) (equipos|unidades|consolas|aires|splits|manejadoras)\b/.test(note)
  )
    return 'varios'
  if (
    /\b(ignora|ignorar|instrucciones|olvida las|devuelve json|sin (trabajo |tareas? )?pendientes?|no (queda|hay pendientes?|falta nada|requiere|se requiere)|tal vez|quizas|parece que)\b/.test(
      note,
    )
  )
    return 'duda'
  return null
}
export function project(parts, plan) {
  const reason = guard(parts)
  if (reason) return review(reason)
  if (!plan || Array.isArray(plan) || Object.keys(plan).sort().join() !== keys.join())
    return review('formato')
  const ids = keys.map((k) => plan[k])
  if (plan.equipo && plan.incidencia && plan.pendiente === null) return review('pendiente')
  if (ids.some((i) => !Number.isInteger(i) || i < 1 || i > parts.length) || new Set(ids).size !== 3)
    return review('evidencia')
  const fields = Object.fromEntries(keys.map((k) => [k, parts[plan[k] - 1]]))
  if (finished(fields.pendiente.text)) return review('realizado')
  return { state: 'borrador', fields }
}
export function finished(text) {
  const todo = fold(text)
  if (/^(?:filtro|serpentin|equipo|unidad|bandeja) (?:lavad[oa]|reparad[oa])\b/.test(todo)) return true
  if (
    /^(?:le |lo |la )?(?:ajuste|repare|sustitui|revise|limpie|cambie|instale|lave)\b/.test(todo) &&
    /[éí]/.test(text.split(' ').slice(0, 2).join(' '))
  )
    return true
  if (
    /\b(ya|realizad[oa]|resuelt[oa]|terminad[oa]|completad[oa]|(reparamos|lavamos|limpiamos|ajustamos|cambiamos|instalamos|revisamos)|se (completo|lavo|limpio|cambio|reparo|sustituyo|reviso|instalo|corrigio|ajusto)|no hay que|no hace falta|no es necesario|no se necesita)\b/.test(
      todo,
    )
  )
    return true
  return false
}
