import assert from 'node:assert/strict'
import { test } from 'node:test'
import { baseline, facingShare, mulberry32, verticalShare } from './tawafuq-stats.mjs'

test('seeded RNG is deterministic', () => {
  const a = mulberry32(1)
  const b = mulberry32(1)
  assert.deepEqual([a(), a(), a()], [b(), b(), b()])
})

test('vertical alignment needs another point on the same page, different line, within tolerance', () => {
  const pts = [
    { page: 1, line: 1, x: 0.5 },
    { page: 1, line: 3, x: 0.51 },
    { page: 1, line: 3, x: 0.9 },
    { page: 2, line: 1, x: 0.5 },
  ]
  assert.equal(verticalShare(pts, 0.02), 0.5)
})

test('facing alignment mirrors x across the spine on the same line', () => {
  const pts = [
    { page: 1, line: 4, x: 0.2 },
    { page: 2, line: 4, x: 0.79 },
    { page: 3, line: 4, x: 0.2 },
  ]
  assert.equal(facingShare(pts, 0.02), 2 / 3)
})

test('baseline reports observed share and a random band', () => {
  const all = new Map([[1, Array.from({ length: 50 }, (_, i) => ({ page: 1, line: (i % 15) + 1, x: (i * 0.37) % 1 }))]])
  const r = baseline(all.get(1).slice(0, 5), all, 0.05, verticalShare, 50, 1)
  assert.ok(r.low <= r.mean && r.mean <= r.high)
  assert.ok(r.observed >= 0 && r.observed <= 1)
})
