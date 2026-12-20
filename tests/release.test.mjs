import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
test('guías bilingües y CI sin pesos', () => {
  for (const f of ['README.md', 'README.en.md']) {
    const s = read(f, 'utf8')
    for (const cmd of [
      'npm ci',
      'npm start',
      'npm run model',
      'npm test',
      'npm run test:ui',
      'npm run check',
      'npm run bench',
      'npm run verify:offline',
      '4324',
    ])
      assert.ok(s.includes(cmd))
  }
  const ci = read('.github/workflows/check.yml', 'utf8')
  for (const cmd of [
    'pull_request:',
    'name: Orbit Parte / Evidencia y revisión',
    'npm ci --omit=optional',
    'npm test',
    'npm run check',
    'npm run test:ui',
  ])
    assert.ok(ci.includes(cmd))
  assert.doesNotMatch(ci, /continue-on-error|npm run (model|bench)/)
})
