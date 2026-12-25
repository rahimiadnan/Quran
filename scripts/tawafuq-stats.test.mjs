import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ALIGN, baseline, facingShare, mulberry32, pageDensity, projected, share, verticalShare } from './tawafuq-stats.mjs'

const P = (page, line, x) => ({ page, line, x })

test('seeded RNG is deterministic', () => {
  const a = mulberry32(1)
  const b = mulberry32(1)
  assert.deepEqual([a(), a(), a()], [b(), b(), b()])
})

test('vertical alignment needs another point on the same page, different line, within tolerance', () => {
  const pts = [P(1, 1, 0.5), P(1, 3, 0.51), P(1, 3, 0.9), P(2, 1, 0.5)]
  assert.equal(verticalShare(pts, 0.02), 0.5)
})

test('facing alignment mirrors x across the spine on the same line', () => {
  const pts = [P(1, 4, 0.2), P(2, 4, 0.79), P(3, 4, 0.2)]
  assert.equal(facingShare(pts, 0.02), 2 / 3)
})

test('a closed-book point keeps x on same-parity pages and mirrors it on opposite parity', () => {
  assert.equal(projected(P(4, 1, 0), P(6, 1, 0.3)), 0.3)
  assert.equal(projected(P(4, 1, 0), P(5, 1, 0.3)), 0.7)
})

test('back-to-back pairs the two sides of a leaf (2|3), not the facing pages (1|2)', () => {
  assert.ok(ALIGN.backToBack(P(2, 5, 0.3), P(3, 5, 0.71), 0.02))
  assert.ok(!ALIGN.backToBack(P(1, 5, 0.3), P(2, 5, 0.71), 0.02))
  assert.ok(ALIGN.facing(P(1, 5, 0.3), P(2, 5, 0.71), 0.02))
  assert.ok(!ALIGN.facing(P(2, 5, 0.3), P(3, 5, 0.71), 0.02))
})

test('the needle reaches up to six pages away at the same physical point', () => {
  assert.ok(ALIGN.needle(P(10, 7, 0.4), P(16, 7, 0.41), 0.02))
  assert.ok(ALIGN.needle(P(10, 7, 0.4), P(15, 7, 0.59), 0.02))
  assert.ok(!ALIGN.needle(P(10, 7, 0.4), P(17, 7, 0.6), 0.02))
  assert.ok(!ALIGN.needle(P(10, 7, 0.4), P(12, 8, 0.4), 0.02))
  assert.equal(share([P(10, 7, 0.4), P(16, 7, 0.41), P(30, 1, 0.5)], 0.02, 'needle'), 2 / 3)
})

test('page density counts points and aligned points per page', () => {
  const d = pageDensity([P(1, 1, 0.5), P(1, 3, 0.505), P(3, 9, 0.1)], 0.02, 4)
  assert.deepEqual(d, [[2, 2], [0, 0], [1, 0], [0, 0]])
})

test('baseline reports observed share and a random band', () => {
  const all = new Map([[1, Array.from({ length: 50 }, (_, i) => P(1, (i % 15) + 1, (i * 0.37) % 1))]])
  const r = baseline(all.get(1).slice(0, 5), all, 0.05, verticalShare, 50, 1)
  assert.ok(r.low <= r.mean && r.mean <= r.high)
  assert.ok(r.observed >= 0 && r.observed <= 1)
})
