import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from '../scripts/trace.mjs'
test('distingue control, intento de conexión y ejecución incompleta', () => {
  const ok = '143 +++ exited with 0 +++'
  const ip = '143 connect(7, {sa_family=AF_INET6, sin6_port=htons(9)}, 28) = -1'
  const sample = { mode: 'real', code: 0, inferences: 50, enginePeakKiB: 1000 }
  assert.equal(inspect(ip, ok, sample), 0)
  assert.equal(inspect(ip, ip + '\n' + ok, sample), 1)
  assert.equal(inspect(ip, 'sendto(3, "", 1, 0, {sa_family=AF_INET}, 16) = -1\n' + ok, sample), 1)
  assert.equal(inspect(ok, ok, sample), 2)
  assert.equal(inspect(ip, '', sample), 2)
  assert.equal(inspect(ip, ok, { ...sample, inferences: 49 }), 2)
  assert.equal(inspect(ip, ok, { ...sample, mode: 'base' }), 2)
})

import { macCheck } from '../scripts/offline-mac.mjs'
test('macOS exige proceso de control normal y bloqueo de TCP y UDP incluso en hijos', () => {
  const ok = { status: 0, signal: null },
    blocked = { status: null, signal: 'SIGKILL' }
  const r = { code: 0, mode: 'real', enginePeakKiB: 1, inferences: 50 }
  assert.equal(macCheck([ok, blocked, blocked, blocked], ok, r), 0)
  assert.equal(macCheck([ok, blocked, ok, blocked], ok, r), 2)
  assert.equal(macCheck([ok, blocked, blocked, blocked], blocked, r), 1)
  assert.equal(macCheck([ok, blocked, blocked, blocked], { status: 1 }, null), 1)
  assert.equal(macCheck([ok, blocked, blocked, blocked], { status: 2 }, null), 2)
  assert.equal(macCheck([ok, blocked, blocked, blocked], ok, { ...r, inferences: 49 }), 2)
  assert.equal(macCheck([ok, blocked, blocked, blocked], { status: 1 }, { ...r, code: 1 }), 1)
})
