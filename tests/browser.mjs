import assert from 'node:assert/strict'
import { once } from 'node:events'
import { chromium } from 'playwright'
import { app } from '../src/http.mjs'

const example = 'Queda revisar desagüe. Split de 12,000 BTU. Gotea por el frente. Se lavó el filtro.'
const split = 'Split de 12,000 BTU'
const plan = { equipo: 2, incidencia: 3, pendiente: 1 }
const browser = await chromium.launch()

async function journey(origin, company, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, serviceWorkers: 'block' })
  page.setDefaultTimeout(5000)
  const external = []
  const errors = []
  let posts = 0
  page.on('pageerror', (error) => errors.push(error.name))
  await page.route('**/*', (route) => {
    const request = route.request()
    if (request.method() === 'POST') posts++
    if (new URL(request.url()).origin === origin) return route.continue()
    external.push('externa')
    return route.abort()
  })
  const note = page.locator('#note')
  const run = page.locator('#run')
  const sample = page.locator('#sample')
  const clear = page.locator('#clear')
  const message = page.locator('#message')
  const rules = page.locator('#reglas')
  const model = page.locator('#modelo')
  const buttons = page.locator('#reglas button, #modelo button')
  const fits = async () =>
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))

  await page.goto(origin)
  await sample.waitFor()
  await page.locator('#status').filter({ hasText: /listo/i }).waitFor()
  assert.equal((await page.locator('#company').innerText()).toLowerCase(), company)
  await fits()
  for (const value of [
    '   ',
    'x'.repeat(1201),
    'Equipo\u009b. Gotea. Falta volver.',
    'Equipo\u0001. Gotea. Falta volver.',
  ]) {
    await note.fill(value)
    await run.click()
    assert.equal(await note.getAttribute('aria-invalid'), 'true')
  }
  assert.equal(posts, 0)

  await sample.click()
  assert.equal(await note.inputValue(), example)
  await run.click()
  await message.filter({ hasText: /coinciden/i }).waitFor()
  assert.equal(await buttons.count(), 6)
  await fits()
  for (const method of [rules, model]) {
    for (const [i, quote] of [split, 'Gotea por el frente', 'Queda revisar desagüe'].entries()) {
      await method.locator('button').nth(i).press('Enter')
      assert.equal(await note.evaluate((e) => e.value.slice(e.selectionStart, e.selectionEnd)), quote)
      assert.equal(await page.locator('textarea:focus').count(), 1)
    }
  }

  // Hold an actual response until the user changes or clears the note.
  for (const edit of [() => note.fill('Nota distinta'), () => clear.click()]) {
    const pending = Promise.withResolvers()
    const release = Promise.withResolvers()
    const done = Promise.withResolvers()
    const hold = async (route) => {
      if (route.request().postDataJSON().method !== 'modelo') return route.fallback()
      const response = await route.fetch()
      pending.resolve()
      await release.promise
      try {
        await route.fulfill({ response })
      } finally {
        done.resolve()
      }
    }
    await page.route('**/api/parte', hold)
    await sample.click()
    await run.click()
    await Promise.race([
      pending.promise,
      page.waitForTimeout(5000).then(() => assert.fail('No se solicitó el modelo')),
    ])
    await rules.locator('button').first().waitFor()
    await edit()
    release.resolve()
    await done.promise
    await page.unroute('**/api/parte', hold)
    assert.equal(await buttons.count(), 0)
    assert.equal(await message.textContent(), '')
  }

  for (const [selector, reason] of [
    ['#incomplete', /indica.*pendiente/i],
    ['#multiple', /separa/i],
  ]) {
    await page.locator(selector).click()
    await run.click()
    await rules.filter({ hasText: /revisar/i }).waitFor()
    await model.filter({ hasText: /revisar/i }).waitFor()
    assert.match(await rules.innerText(), reason)
    assert.equal(await buttons.count(), 0)
    await fits()
  }

  // Select the second occurrence, including after an astral character.
  const repeated = '🔧 Gotea. Split. Gotea. Falta volver.'
  const citation = (text) => {
    const start = repeated.lastIndexOf(text)
    return { text, start, end: start + text.length }
  }
  const fields = {
    equipo: citation('Split'),
    incidencia: citation('Gotea'),
    pendiente: citation('Falta volver'),
  }
  const vary = async (route) => {
    if (route.request().postDataJSON().method === 'modelo') {
      return route.fulfill({ json: { state: 'borrador', fields } })
    }
    const first = { text: 'Gotea', start: 3, end: 8 }
    return route.fulfill({ json: { state: 'borrador', fields: { ...fields, incidencia: first } } })
  }
  await page.route('**/api/parte', vary)
  await note.fill(repeated)
  await run.click()
  await message.filter({ hasText: /difieren/i }).waitFor()
  assert.equal(await buttons.count(), 6)
  await model.locator('button').nth(1).click()
  assert.equal(await note.evaluate((e) => e.selectionStart), repeated.lastIndexOf('Gotea'))
  await page.unroute('**/api/parte', vary)

  await sample.click()
  await page.route('**/api/parte', (route) =>
    route.request().postDataJSON().method === 'modelo'
      ? route.fulfill({ json: { state: 'no_disponible' } })
      : route.fallback(),
  )
  await run.click()
  await model.filter({ hasText: /no disponible/i }).waitFor()
  await rules.locator('button').first().waitFor()
  assert.equal(await buttons.count(), 3)
  assert.doesNotMatch(await message.innerText(), /coinciden/i)

  await page.route('**/api/parte', (route) => route.fulfill({ status: 409, json: {} }))
  await run.click()
  await page
    .locator('#status')
    .filter({ hasText: /recarga/i })
    .waitFor()
  await sample.click()
  assert.ok(await run.isDisabled())
  await clear.click()
  assert.equal(await note.inputValue(), '')
  assert.equal(await buttons.count(), 0)
  await page.unroute('**/api/parte')
  await page.route('**/api/config', async (route) => {
    const config = await (await route.fetch()).json()
    return route.fulfill({ json: { ...config, model: 'no_disponible' } })
  })
  await page.reload()
  await model.filter({ hasText: /no disponible/i }).waitFor()
  await sample.click()
  await run.click()
  await message.filter({ hasText: /reglas/i }).waitFor()
  assert.equal(await model.locator('button').count(), 0)
  assert.equal(await rules.locator('button').count(), 3)

  await page.unroute('**/api/config')
  let first = true
  await page.route('**/api/config', async (route) => {
    const config = await (await route.fetch()).json()
    const json = first ? { ...config, model: 'cargando' } : { ...config, instance: 'reinicio' }
    first = false
    return route.fulfill({ json })
  })
  await page.reload()
  assert.equal(await note.inputValue(), '')
  await page
    .locator('#status')
    .filter({ hasText: /cargando/i })
    .waitFor()
  await page
    .locator('#status')
    .filter({ hasText: /recarga/i })
    .waitFor()
  assert.ok(await run.isDisabled())
  assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0)
  assert.deepEqual(external, [])
  assert.deepEqual(errors, [])
  await fits()
  await page.close()
  console.log('Interfaz · doble de prueba ·', company, width, 'OK')
}

try {
  for (const company of ['norte', 'sur']) {
    const server = app(company, async () => ({
      close() {},
      ask: async (lines) => (lines.length === 4 ? plan : { equipo: 1, incidencia: 2, pendiente: null }),
    }))
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    try {
      for (const width of [1360, 390])
        await journey('http://127.0.0.1:' + server.address().port, company, width)
    } finally {
      server.close()
    }
  }
} finally {
  await browser.close()
}
