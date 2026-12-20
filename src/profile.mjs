const installs = new Map([
  ['norte', ['parte']],
  ['sur', ['repuesto', 'garantia', 'seguimiento', 'orden', 'parte']],
  ['este', ['pliego']],
])
const modules = new Set(['parte', 'orden', 'seguimiento', 'garantia', 'repuesto', 'pliego'])
export function profile(value) {
  const p =
    typeof value === 'string' ? { schema: 1, company: value, modules: installs.get(value) } : value
  if (
    !p ||
    Object.keys(p).sort().join() !== 'company,modules,schema' ||
    p.schema !== 1 ||
    !installs.has(p.company) ||
    !Array.isArray(p.modules) ||
    new Set(p.modules).size !== p.modules.length ||
    p.modules.some((x) => !modules.has(x))
  )
    throw Error('Perfil inválido')
  return Object.freeze({ company: p.company, enabled: p.modules.includes('parte') })
}
