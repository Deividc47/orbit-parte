// Run explicitly on a prepared laptop. Uses only synthetic inputs and fresh browser state.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { chromium } from 'playwright'
import { app } from '../src/http.mjs'
import { launch } from '../src/child.mjs'

// Track a synthetic canary even in diagnostics emitted by the server.
const marker = randomUUID()
let leak = false
const inspect = (text) => {
  if (text.includes(marker)) leak = true
}

for (const stream of [process.stdout, process.stderr]) {
  const write = stream.write.bind(stream)
  stream.write = (chunk, ...options) => {
    inspect(String(chunk))
    return write(chunk, ...options)
  }
}
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1360, height: 900 }, serviceWorkers: 'block' })
page.setDefaultTimeout(45000)
let worker,
  server,
  external = 0
const paths = new Set()
const start = async (name, port = 0) => {
  server = app(name, async () => {
    worker = await launch()
    return worker
  })
  server.listen(port, '127.0.0.1')
  await once(server, 'listening')
  return server.address().port
}
const stop = async () => {
  if (server?.listening) await new Promise((resolve) => server.close(resolve))
}
const ready = () =>
  page
    .locator('#status')
    .filter({ hasText: /modelo listo/i })
    .waitFor()
const run = async (button) => {
  if (button) await page.click('#' + button)
  await page.click('#run')
  await page.locator('#run:enabled').waitFor()
  return page.locator('#phase').textContent()
}
const note = page.locator('#note')
try {
  mkdirSync('runs', { recursive: true })
  const port = await start('norte')
  const origin = 'http://127.0.0.1:' + port
  page.on('console', (m) => inspect(m.text()))
  page.on('pageerror', (e) => inspect(e.message))
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    inspect(url.href)
    if (url.origin !== origin) {
      external++
      return route.abort()
    }
    paths.add(url.pathname)
    return route.continue()
  })
  await page.goto(origin)
  await ready()
  assert.equal(await run('sample'), 'Borrador')
  const verify = async () => {
    for (const side of ['reglas', 'modelo']) {
      const fields = page.locator('#' + side + ' button')
      assert.equal(await fields.count(), 3)
      for (const [i, text] of [
        'Split de 12,000 BTU',
        'Gotea por el frente',
        'Queda revisar desagüe',
      ].entries()) {
        await fields.nth(i).click()
        assert.equal(await note.evaluate((e) => e.value.slice(e.selectionStart, e.selectionEnd)), text)
      }
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await verify()
  await page.screenshot({ path: 'runs/desktop.png', fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  await verify()
  await page.screenshot({ path: 'runs/mobile.png', fullPage: true })
  for (const id of ['incomplete', 'multiple']) {
    assert.equal(await run(id), 'Revisar')
    assert.equal(await page.locator('#modelo button, #reglas button').count(), 0)
  }
  await note.fill('Consola. No enciende. Queda volver. ' + marker)
  await run()
  await page.click('#clear')
  assert.equal(await note.inputValue(), '')
  assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0)
  assert.deepEqual(
    await page.evaluate(async () => [...(await indexedDB.databases()), ...(await caches.keys())]),
    [],
  )
  assert.deepEqual(await page.context().cookies(), [])
  worker.close()
  assert.equal(await run('sample'), 'Solo reglas')
  await stop()
  await start('sur', port)
  await page.click('#run')
  await page
    .locator('#status')
    .filter({ hasText: /recarga/i })
    .waitFor()
  assert.ok(await page.isDisabled('#run'))
  await page.reload()
  await ready()
  assert.equal((await page.textContent('#company')).trim(), 'sur')
  assert.equal(await note.inputValue(), '')
  assert.equal(await run('sample'), 'Borrador')
  assert.equal(external, 0)
  for (const file of readdirSync('runs').filter((x) => /\.(json|log)$/.test(x)))
    inspect(readFileSync('runs/' + file, 'utf8'))
  assert.equal(leak, false)
  console.log('Qwen real · Norte y Sur · escritorio y móvil · reinicio y revisión OK')
  console.log('Solicitudes externas', external, '· rutas locales', [...paths].join(' '))
} finally {
  await browser.close()
  await stop()
}
