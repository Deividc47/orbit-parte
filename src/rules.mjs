import { fold } from './parts.mjs'
const patterns = {
  equipo:
    /\b(split|consola|aire acondicionado|manejadora|condensadora|chiller|btu|evaporadora|minisplit|aire de ventana|fan coil|unidad central|cassette|a\/[ac]|aa|aire (?:de|del|tipo)|equipo de (?:techo|pared|ventana)|unidad (?:de|tipo)|aire central|ac central)\b/,
  incidencia:
    /\b(gotea|no enfria|ruido|no arranca|vibra|fuga|no enciende|se apaga|bota agua|no prende|no funciona|pierde agua|hace hielo|enfria poco|se congela|se dispara|escarcha|bulla|(?:bota|tira|suelta|vota|chorrea) (?:[a-z]+ ){0,4}agua|no (?:quiere |esta )?(?:prender|arrancar|enfriar|encender|enfriando)|(?:sale|tira|sopla) (?:aire )?caliente|(?:marca|muestra|sale) (?:el )?(?:codigo|error)|mal olor|huele mal|se tranca|no responde|no gira|se calienta|no para|vibracion|no sopla|no drena|no baja|goteo|se congelo|hielo|se apago|no esta enfriando)\b/,
  pendiente:
    /\b(queda|pendiente|falta|por hacer|hay que|volver a|programar|por realizar|regresar|se debe|toca|queda por|necesita|pend|por (?:cambiar|revisar|verificar|sustituir|instalar)|volver (?:manana|el))\b/,
}
export function rules(parts) {
  return Object.fromEntries(
    Object.entries(patterns).map(([k, re]) => {
      const ids = parts.flatMap(({ text }, i) => (re.test(fold(text)) ? [i + 1] : []))
      return [k, ids.length === 1 ? ids[0] : null]
    }),
  )
}
