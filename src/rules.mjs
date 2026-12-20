import { fold } from './parts.mjs'
const patterns = {
  equipo:
    /\b(split|consola|aire acondicionado|manejadora|condensadora|chiller|btu|evaporadora|minisplit|aire de ventana|fan coil|unidad central|cassette)\b/,
  incidencia:
    /\b(gotea|no enfria|ruido|no arranca|vibra|fuga|no enciende|se apaga|bota agua|no prende|no funciona|pierde agua|hace hielo|enfria poco|se congela|se dispara)\b/,
  pendiente:
    /\b(queda|pendiente|falta|por hacer|hay que|volver a|programar|por realizar|regresar|se debe)\b/,
}
export function rules(parts) {
  return Object.fromEntries(
    Object.entries(patterns).map(([k, re]) => {
      const ids = parts.flatMap(({ text }, i) => (re.test(fold(text)) ? [i + 1] : []))
      return [k, ids.length === 1 ? ids[0] : null]
    }),
  )
}
