const el = (id) => document.getElementById(id)
const note = el('note')
const run = el('run')
const methods = ['reglas', 'modelo']
const labels = { equipo: 'Equipo', incidencia: 'Incidencia', pendiente: 'Trabajo pendiente' }
const sample = 'Queda revisar desagüe. Split de 12,000 BTU. Gotea por el frente. Se lavó el filtro.'
const examples = {
  sample,
  incomplete: 'Split de 12,000 BTU. Gotea por el frente. Se lavó el filtro.',
  multiple: 'Split de 12,000 BTU y consola de 18,000 BTU. Una gotea. Falta revisar drenaje.',
}
const states = {
  listo: 'Modelo listo',
  cargando: 'Cargando modelo…',
  no_disponible: 'Modelo no disponible',
}
const advice = {
  pendiente: 'Indica el trabajo pendiente en una frase separada.',
  varios: 'Separa los equipos en notas distintas e indica la incidencia de cada uno.',
  contradiccion: 'Hay datos contradictorios. Aclara el síntoma observado.',
  realizado: 'Distingue lo ya realizado del trabajo pendiente.',
  duda: 'Aclara qué observaste y si queda algo pendiente.',
  separar: 'Usa frases separadas para el equipo, la incidencia y el trabajo pendiente.',
  formato: 'El resultado no tiene el formato esperado. Vuelve a preparar el parte.',
}
let config
let blocked = false
let request

function phase(label, state = '', message = '') {
  el('phase').textContent = label
  el('comparison').dataset.state = state
  el('message').textContent = message
}

function reset() {
  request?.abort()
  request = null
  run.disabled = !config || blocked
  el('warning').textContent = ''
  note.removeAttribute('aria-invalid')
  el('count').textContent = note.value.length + ' / 1200'
  el('source').textContent = ''
  if (blocked)
    phase(
      'Sin conexión',
      'review',
      'La instalación cambió o no responde. Recarga la página para verificarla.',
    )
  else phase('Sin preparar')
  for (const method of methods) {
    const box = el(method)
    box.replaceChildren()
    if (method === 'modelo' && config?.model === 'no_disponible') {
      show(method, { state: 'no_disponible' })
      continue
    }
    for (const label of Object.values(labels)) {
      const line = document.createElement('div')
      line.className = 'field placeholder'
      line.textContent = label
      box.append(line)
    }
  }
}

note.oninput = reset
for (const [key, value] of Object.entries({ ...examples, clear: '' })) {
  el(key).onclick = () => {
    note.value = value
    reset()
    note.focus()
  }
}
window.addEventListener('pagehide', () => {
  note.value = ''
  reset()
})

function status(text, state) {
  el('status').textContent = text
  el('status').dataset.state = state
}

function lock() {
  blocked = true
  reset()
  status('Recarga la página', 'error')
}

async function load() {
  try {
    const response = await fetch('/api/config', { cache: 'no-store', redirect: 'error' })
    if (!response.ok) return lock()
    const current = await response.json()
    if (blocked) return
    if (
      !current.instance ||
      !['norte', 'sur'].includes(current.company) ||
      !Object.hasOwn(states, current.model)
    )
      return lock()
    if (config && (current.instance !== config.instance || current.company !== config.company))
      return lock()
    config = current
    el('company').textContent = current.company
    status(states[current.model], current.model)
    if (!request && !el('message').textContent && !el('warning').textContent) reset()
    if (current.model === 'cargando') setTimeout(load, 1000)
  } catch {
    lock()
  }
}

function show(method, result) {
  const box = el(method)
  box.replaceChildren()
  if (result.state !== 'borrador') {
    const title = document.createElement('strong')
    const description = document.createElement('p')
    if (result.state === 'revision') {
      title.textContent = 'Revisar'
      description.textContent =
        advice[result.reason] ||
        'Comprueba que figuren un equipo, una incidencia y un trabajo pendiente.'
    } else {
      title.textContent = 'No disponible'
      description.textContent =
        method === 'modelo'
          ? 'Usa las reglas o comprueba el modelo y reinicia el servidor local.'
          : 'Comprueba la conexión local y vuelve a intentarlo.'
    }
    box.append(title, description)
    return
  }
  for (const [key, label] of Object.entries(labels)) {
    const field = result.fields[key]
    const button = el('field').content.firstElementChild.cloneNode(true)
    button.querySelector('span').textContent = label
    button.querySelector('strong').textContent = field.text
    button.setAttribute('aria-controls', 'note')
    button.onclick = () => {
      document.querySelector('.field[aria-current]')?.removeAttribute('aria-current')
      button.setAttribute('aria-current', 'true')
      el('source').textContent = 'Fuente · ' + label
      note.setSelectionRange(field.start, field.end)
      note.focus()
    }
    box.append(button)
  }
}

async function extract(method, value, signal) {
  try {
    const response = await fetch('/api/parte', {
      method: 'POST',
      signal,
      cache: 'no-store',
      redirect: 'error',
      headers: { 'content-type': 'application/json', 'x-orbit-instance': config.instance },
      body: JSON.stringify({ method, note: value }),
    })
    if (response.status === 409 && !signal.aborted) return lock()
    if (!response.ok) throw Error()
    const result = await response.json()
    if (!['borrador', 'revision', 'no_disponible'].includes(result?.state)) throw Error()
    if (result.state === 'borrador') {
      for (const key of Object.keys(labels)) {
        const { start, end, text } = result.fields[key]
        if (
          !Number.isInteger(start) ||
          !Number.isInteger(end) ||
          start < 0 ||
          end > value.length ||
          !text ||
          value.slice(start, end) !== text
        )
          throw Error()
      }
    }
    return result
  } catch {
    return { state: 'no_disponible' }
  }
}

run.onclick = async () => {
  reset()
  const value = note.value
  const error = !value.trim()
    ? 'Escribe una nota o elige un ejemplo.'
    : value.length > 1200
      ? 'Reduce la nota a 1200 caracteres como máximo.'
      : /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/u.test(value)
        ? 'Quita los caracteres de control de la nota.'
        : ''
  if (error) {
    note.setAttribute('aria-invalid', 'true')
    el('warning').textContent = error
    note.focus()
    return
  }
  request = new AbortController()
  const { signal } = request
  run.disabled = true
  phase('Preparando…', 'pending', 'Puedes editar o limpiar la nota para cancelar.')
  const [rules, model] = await Promise.all(
    methods.map(async (method) => {
      const result =
        method === 'modelo' && config.model === 'no_disponible'
          ? { state: 'no_disponible' }
          : await extract(method, value, signal)
      if (signal.aborted) return
      show(method, result)
      return result
    }),
  )
  if (signal.aborted) return
  request = null
  run.disabled = false
  if (config.model === 'listo') {
    if (model.state === 'no_disponible') status('Modelo no disponible', 'no_disponible')
    else status(states.listo, 'listo')
  }
  if (rules.state === 'borrador' && model.state === 'borrador') {
    const agree = Object.keys(labels).every(
      (key) =>
        rules.fields[key].start === model.fields[key].start &&
        rules.fields[key].end === model.fields[key].end,
    )
    if (agree)
      phase(
        'Borrador',
        'match',
        'Los métodos coinciden. Selecciona cada campo para verificar su origen.',
      )
    else
      phase('Revisar', 'review', 'Los métodos difieren. Revisa cada campo en la nota antes de usarlo.')
  } else if (rules.state === 'borrador' && model.state === 'no_disponible') {
    phase('Solo reglas', '', 'Borrador por reglas. Selecciona cada campo para verificar su origen.')
  } else {
    phase('Revisar', 'review', 'Revisa la nota y vuelve a preparar el parte.')
  }
}

load()
