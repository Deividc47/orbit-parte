import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { app } from '../src/http.mjs'
test('apagado, origen, identidad de proceso y funcionamiento sin pesos', async (t) => {
  for (const name of ['este', 'norte', 'sur']) {
    let calls = 0
    const s = app(name, async () => {
      calls++
      throw Error()
    })
    s.listen(0, '127.0.0.1')
    await once(s, 'listening')
    t.after(() => s.close())
    const url = 'http://127.0.0.1:' + s.address().port
    const config = await fetch(url + '/api/config')
    if (name === 'este') {
      assert.equal(config.status, 404)
      assert.equal((await fetch(url + '/api/parte', { method: 'POST' })).status, 404)
      assert.equal(calls, 0)
      continue
    }
    const c = await config.json()
    assert.equal(c.company, name)
    const body = { note: 'Consola. Gotea. Queda revisar.', method: 'reglas' }
    const post = (data, origin = url, id = c.instance) =>
      fetch(url + '/api/parte', {
        method: 'POST',
        headers: { origin, 'content-type': 'application/json', 'x-orbit-instance': id },
        body: JSON.stringify(data),
      })
    assert.equal((await post(body, 'https://ejemplo.invalid')).status, 403)
    assert.equal((await post(body, url, 'vieja')).status, 409)
    assert.equal((await post({ ...body, company: 'sur' })).status, 400)
    assert.equal((await post({ ...body, note: 'a'.repeat(8200) })).status, 413)
    assert.equal((await (await post(body)).json()).state, 'borrador')
    assert.equal((await (await post({ ...body, method: 'modelo' })).json()).state, 'no_disponible')
  }
})
