import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { profile } from './profile.mjs'
import { extract } from './extract.mjs'
import { split } from './parts.mjs'
import { launch } from './child.mjs'
const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/app.mjs', ['app.mjs', 'text/javascript']],
  ['/style.css', ['style.css', 'text/css']],
])
export function app(name, load = launch) {
  const p = profile(name),
    instance = randomUUID()
  let child,
    closed = false,
    busy = false,
    loading = p.enabled
  if (p.enabled)
    load()
      .then((c) => {
        if (closed) c.close()
        else child = c
      })
      .catch(() => {})
      .finally(() => {
        loading = false
      })
  const server = createServer(async (req, res) => {
    const host = '127.0.0.1:' + req.socket.localPort
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'",
    )
    const send = (status, data = {}) =>
      res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(data))
    if (!p.enabled) return send(404)
    if (req.headers.host !== host) return send(403)
    if (req.method === 'GET' && req.url === '/api/config')
      return send(200, {
        company: p.company,
        instance,
        model: loading ? 'cargando' : child && !child.failed ? 'listo' : 'no_disponible',
      })
    if (req.method === 'GET' && assets.has(req.url)) {
      const [file, type] = assets.get(req.url)
      try {
        const bytes = await readFile(new URL('../public/' + file, import.meta.url))
        return res.writeHead(200, { 'Content-Type': type + '; charset=utf-8' }).end(bytes)
      } catch {
        return send(404)
      }
    }
    if (req.method !== 'POST' || req.url !== '/api/parte') return send(404)
    if (req.headers.origin !== 'http://' + host) return send(403)
    if (req.headers['x-orbit-instance'] !== instance) return send(409)
    if (req.headers['content-type'] !== 'application/json') return send(415)
    try {
      let n = 0
      const buf = []
      for await (const chunk of req) {
        n += chunk.length
        if (n > 8192) return send(413)
        buf.push(chunk)
      }
      const x = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(buf)))
      if (!x || Object.keys(x).sort().join() !== 'method,note') return send(400)
      split(x.note)
      if (x.method === 'reglas') return send(200, await extract(x.note, 'reglas'))
      if (x.method !== 'modelo') return send(400)
      if (!child || child.failed || busy) return send(200, { state: 'no_disponible' })
      busy = true
      try {
        return send(200, await extract(x.note, 'modelo', child.ask))
      } finally {
        busy = false
      }
    } catch {
      return send(400)
    }
  })
  server.on('close', () => {
    closed = true
    child?.close()
  })
  return server
}
