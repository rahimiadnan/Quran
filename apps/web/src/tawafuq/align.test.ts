import { describe, expect, it } from 'vitest'
import { ALIGN, alignedPairs, facingPage, leafPage, projected, spreadStart } from './align'

const P = (page: number, line: number, x: number) => ({ page, line, x })

// Same cases as scripts/tawafuq-stats.test.mjs, so browser and build-time rules cannot drift.
describe('tawafuq geometry', () => {
  it('keeps x on same-parity pages and mirrors it on opposite parity', () => {
    expect(projected(P(4, 1, 0), P(6, 1, 0.3))).toBe(0.3)
    expect(projected(P(4, 1, 0), P(5, 1, 0.3))).toBe(0.7)
  })

  it('distinguishes facing pages (1|2) from the two sides of a leaf (2|3)', () => {
    expect(ALIGN.backToBack(P(2, 5, 0.3), P(3, 5, 0.71), 0.02)).toBe(true)
    expect(ALIGN.backToBack(P(1, 5, 0.3), P(2, 5, 0.71), 0.02)).toBe(false)
    expect(ALIGN.facing(P(1, 5, 0.3), P(2, 5, 0.71), 0.02)).toBe(true)
    expect(ALIGN.facing(P(2, 5, 0.3), P(3, 5, 0.71), 0.02)).toBe(false)
    expect([facingPage(1), facingPage(2), leafPage(2), leafPage(3), spreadStart(4)]).toEqual([2, 1, 3, 2, 3])
  })

  it('reaches up to six pages with the needle', () => {
    expect(ALIGN.needle(P(10, 7, 0.4), P(16, 7, 0.41), 0.02)).toBe(true)
    expect(ALIGN.needle(P(10, 7, 0.4), P(15, 7, 0.59), 0.02)).toBe(true)
    expect(ALIGN.needle(P(10, 7, 0.4), P(17, 7, 0.6), 0.02)).toBe(false)
  })

  it('lists each aligned pair once with its first matching rule', () => {
    const pts = [P(1, 1, 0.5), P(1, 3, 0.505), P(2, 1, 0.5)]
    expect(alignedPairs(pts, 0.02, ['vertical', 'facing']).map((p) => p.type)).toEqual(['vertical', 'facing'])
  })
})
