import { launch } from '../src/child.mjs'
import { extract } from '../src/extract.mjs'
let child
try {
  child = await launch()
  const r = await extract('Consola. No enciende. Queda volver.', 'modelo', child.ask)
  if (r.state === 'no_disponible') throw Error()
  console.log('Calentamiento real', r.state)
  if (
    r.state !== 'borrador' ||
    r.fields.equipo.text !== 'Consola' ||
    r.fields.incidencia.text !== 'No enciende' ||
    r.fields.pendiente.text !== 'Queda volver'
  )
    process.exitCode = 1
} catch {
  console.error('Sin inferencia')
  process.exitCode = 2
} finally {
  child?.close()
}
