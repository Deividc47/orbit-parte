import { split, project, guard, review } from './parts.mjs'
import { rules } from './rules.mjs'
export async function extract(note, method, ask) {
  const parts = split(note)
  if (!['reglas', 'modelo'].includes(method)) throw Error('Método')
  const reason = guard(parts)
  if (reason) return review(reason)
  if (method === 'reglas') return project(parts, rules(parts))
  if (!ask) return { state: 'no_disponible' }
  try {
    const plan = await ask(parts.map((p) => p.text))
    return project(parts, plan)
  } catch {
    return { state: 'no_disponible' }
  }
}
