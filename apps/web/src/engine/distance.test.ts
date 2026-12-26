// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { evaluateClaim } from './claims'
import {
  DEFAULT_DISTANCE,
  distanceAt,
  distanceTable,
  huntNeighbours,
  huntPairs,
  LETTER_RECIPES,
  parseRef,
  ratioHits,
  scanStream,
  wordDistance,
  type DistanceUnit,
} from './distance'
import { loadClaims, loadCorpus } from './testData'

const corpus = loadCorpus()
const STAR = { surah: 53, ayah: 1, word: 1 }
const EARTH = { surah: 53, ayah: 32, word: 18 }

describe('word distance', () => {
  it('finds the Sirius anchors and measures 860 letters start to start', () => {
    const s = scanStream(corpus, false, false)
    expect(s.tokens.find((t) => t.surah === 53 && t.ayah === 32 && t.word === 18)?.text).toBe('ٱلْأَرْضِ')
    expect(wordDistance(corpus, STAR, EARTH, 'letters', DEFAULT_DISTANCE)).toBe(860)
    expect(wordDistance(corpus, EARTH, STAR, 'letters', DEFAULT_DISTANCE)).toBe(860)
    expect(wordDistance(corpus, STAR, EARTH, 'words', DEFAULT_DISTANCE)).toBe(223)
    expect(wordDistance(corpus, STAR, EARTH, 'verses', DEFAULT_DISTANCE)).toBe(31)
  })

  it('gives every recipe and none of the 24 letter recipes reaches 861', () => {
    const rows = distanceTable(corpus, STAR, EARTH)!
    const letters = rows.filter((r) => r.unit === 'letters').map((r) => r.value)
    expect(letters).toHaveLength(LETTER_RECIPES.length)
    expect(letters).not.toContain(861)
    expect([Math.min(...letters), Math.max(...letters)]).toEqual([854, 1144])
  })

  it('returns null for words that do not exist', () => {
    expect(wordDistance(corpus, STAR, { surah: 53, ayah: 32, word: 99 }, 'letters', DEFAULT_DISTANCE)).toBeNull()
    expect(parseRef('53:1')).toBeNull()
    expect(parseRef('53:1:0')).toBeNull()
  })

  it('counts the Basmala only when asked, across surah boundaries', () => {
    const a = { surah: 1, ayah: 7, word: 1 }
    const b = { surah: 2, ayah: 1, word: 1 }
    const without = wordDistance(corpus, a, b, 'letters', DEFAULT_DISTANCE)!
    const withB = wordDistance(corpus, a, b, 'letters', { ...DEFAULT_DISTANCE, basmala: true })!
    expect(withB - without).toBe(19)
  })
})

describe('number hunter', () => {
  it('matches a brute-force count on a short surah for every unit and position', () => {
    for (const unit of ['letters', 'words', 'verses'] as DistanceUnit[]) {
      for (const position of ['start', 'between', 'inclusive'] as const) {
        const r = { ...DEFAULT_DISTANCE, position, spaces: unit === 'letters' }
        const s = scanStream(corpus, r.small, r.basmala)
        const lo = s.surahStart[67]
        const hi = s.surahStart[68]
        const n = unit === 'letters' ? 200 : unit === 'words' ? 40 : 3
        let brute = 0
        for (let i = lo; i < hi; i++) for (let j = i + 1; j < hi; j++) if (distanceAt(s, i, j, unit, r) === n) brute++
        expect(huntPairs(corpus, n, unit, r, 67).count, `${unit}/${position}`).toBe(brute)
      }
    }
  })

  it('shows 861 is an ordinary distance in surah 53', () => {
    const hit = huntPairs(corpus, 861, 'letters', DEFAULT_DISTANCE, 53, 5)
    expect(hit.count).toBe(27)
    expect(hit.examples).toHaveLength(5)
    const near = huntNeighbours(corpus, 861, 'letters', DEFAULT_DISTANCE, 53)
    expect(near.counts).toHaveLength(20)
    expect(near.withHit).toBe(20)
    expect(near.mean).toBeGreaterThan(hit.count)
  })
})

describe('ratio checker', () => {
  it('finds 91/53 among many surah pairs near 1.711, with closer ones', () => {
    const r = ratioHits(corpus, 1.711, 0.0035, 'surah')
    expect(r.total).toBe(114 * 113)
    expect(r.hits.some((h) => h.a === 91 && h.b === 53)).toBe(true)
    expect(r.hits.length).toBeGreaterThanOrEqual(25)
    expect(r.hits[0]).toMatchObject({ a: 77, b: 45 })
    expect(r.randomShare).toBeGreaterThan(0.9)
  })
})

describe('web claims', () => {
  const claims = new Map(loadClaims().map((c) => [c.id, c]))
  it('Sirius 861 is not reproduced and its chance test reports the 27 other pairs', () => {
    const r = evaluateClaim(corpus, claims.get('web-sirius-861')!)
    expect(r.checks[0].value).toBe(860)
    expect(r.variants.map((v) => v.checks[0].value)).toEqual([854, 865, 916, 921, 1083])
    expect(r.chance).toMatchObject({ type: 'distance_hits', count: 27 })
  })
  it('Sirius radius is flagged as overstated precision', () => {
    const r = evaluateClaim(corpus, claims.get('web-sirius-radius')!)
    expect(r.flags.map((f) => f.flag)).toContain('overstated_precision')
    expect(r.chance.type === 'ratio_hits' && r.chance.hits.length).toBeGreaterThanOrEqual(25)
  })
  it('golden ratio: surah numbers alone give 89/55 as close to φ as the claimed value', () => {
    const r = evaluateClaim(corpus, claims.get('math-golden-ratio')!)
    expect(r.chance.type === 'ratio_hits' && r.chance.hits.map((h) => `${h.a}/${h.b}`)).toEqual(['89/55'])
  })
})
