// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { runRecipe } from '../engine/recipe'
import { loadControlPairs, loadCorpus } from '../engine/testData'
import {
  jaccard,
  lemmaRecipeCounts,
  MUQATTAAT,
  mulberry32,
  muqattaat,
  PAIR_RECIPES,
  randomPairBaseline,
  rhyme,
  ringAll,
  ringScore,
  ringTest,
  scanPairs,
  surahSimilarity,
} from './analysis'

const corpus = loadCorpus()
const pairs = loadControlPairs()

describe('discover: word pairs', () => {
  it('the one-pass table agrees with the recipe engine for every control pair and recipe', () => {
    const table = lemmaRecipeCounts(corpus)
    const targets = new Set(pairs.flatMap((p) => [p.a, p.b]).map((x) => x.normalize('NFD')))
    // Only these lemmas' words can match, so a reduced corpus gives the same counts much faster.
    const mini = { ...corpus, words: corpus.words.filter((w) => w.lemma && targets.has(w.lemma.normalize('NFD'))) }
    for (const p of pairs)
      for (const target of [p.a, p.b])
        PAIR_RECIPES.forEach((r, i) => {
          expect(table.get(target.normalize('NFD'))![i], `${target} ${r.id}`).toBe(runRecipe(mini, { ...r.recipe, target }).count)
        })
  })

  it('counts control pairs equal under the default recipe and under any recipe', () => {
    const s = scanPairs(corpus, pairs)
    expect(s.rows).toHaveLength(pairs.length)
    expect(s.equalSome).toBeGreaterThanOrEqual(s.equalDefault)
    const b = randomPairBaseline(corpus)
    expect(b.pairs).toBeGreaterThan(1000)
    expect(b.equalSome).toBeGreaterThan(b.equalDefault)
  })
})

describe('discover: rhyme', () => {
  it('Surah 112 ends every verse with dal', () => {
    const s = rhyme(corpus).surahs.find((x) => x.surah === 112)!
    expect(s.endings).toEqual(['د', 'د', 'د', 'د'])
    expect(s.share).toBe(1)
  })

  it('covers all 114 surahs and compares with a shuffled-order baseline', () => {
    const r = rhyme(corpus)
    expect(r.surahs).toHaveLength(114)
    expect(r.sameNextShuffled).toBeGreaterThan(0)
    expect(r.sameNextShuffled).toBeLessThan(1)
  })
})

describe('discover: ring', () => {
  const s = (...x: string[]) => new Set(x)

  it('scores a perfect mirror as 1 and is deterministic', () => {
    expect(ringScore([s('a'), s('b'), s('c'), s('b'), s('a')])).toBe(1)
    expect(mulberry32(7)()).toBe(mulberry32(7)())
    const sets = [s('a', 'x'), s('b'), s('c'), s('d'), s('b'), s('a')]
    expect(ringTest(sets, 3)).toEqual(ringTest(sets, 3))
  })

  it('jaccard is symmetric and bounded', () => {
    expect(jaccard(s('a', 'b'), s('b', 'c'))).toBeCloseTo(1 / 3)
    expect(jaccard(s(), s())).toBe(0)
  })

  it('tests every surah with at least 6 verses and reports a p-value', () => {
    const r = ringAll(corpus)
    expect(r.rows.length).toBe(corpus.surahs.filter((x) => x.ayahCount >= 6).length)
    for (const row of r.rows) expect(row.p).toBeGreaterThan(0)
  })
})

describe('discover: the verdict texts stay true for the pinned data', () => {
  it('control pairs balance about as often as comparable random pairs', () => {
    const s = scanPairs(corpus, pairs)
    const b = randomPairBaseline(corpus)
    expect(Math.abs(s.equalSome / s.rows.length - b.equalSome)).toBeLessThan(0.15)
    expect(Math.abs(s.equalDefault / s.rows.length - b.equalDefault)).toBeLessThan(0.1)
  })

  it('verse-ending rhyme is above its shuffled baseline', () => {
    const r = rhyme(corpus)
    expect(r.sameNext).toBeGreaterThan(r.sameNextShuffled + 0.05)
  })

  it('ring hits are no more than chance would give', () => {
    const r = ringAll(corpus)
    expect(r.above).toBeLessThanOrEqual(Math.ceil(r.rows.length * 0.05) + 2)
  })

  it('adjacent similarity is mostly size: a modest effect remains after controlling for it', () => {
    const r = surahSimilarity(corpus)
    expect(r.meanPercentileSized).toBeLessThan(r.meanPercentile)
    expect(r.meanPercentileSized).toBeGreaterThan(0.5)
    expect(r.meanPercentileSized).toBeLessThan(0.7)
  })

  it('muqatta’at letters are close to chance overall, with Qaf (50) and Nun (68) in the top 10', () => {
    const m = muqattaat(corpus)
    expect(m.aboveAverage / m.cases).toBeGreaterThan(0.4)
    expect(m.aboveAverage / m.cases).toBeLessThan(0.7)
    expect(Math.abs(m.medianRank - m.surahCount / 2)).toBeLessThan(15)
    const rank = (s: number) => m.rows.find((r) => r.surah === s)!.stats[0].rank
    expect(rank(50)).toBeLessThanOrEqual(10)
    expect(rank(68)).toBeLessThanOrEqual(10)
  })
})

describe('discover: adjacent surahs and muqatta’at', () => {
  it('reports similarity by distance for 113 adjacent pairs', () => {
    const r = surahSimilarity(corpus)
    expect(r.adjacent).toHaveLength(113)
    expect(r.byDistance[0].d).toBe(1)
  })

  it('covers the 29 surahs with disjointed letters; Qaf is above its Quran-wide share in Surah 50', () => {
    expect(MUQATTAAT).toHaveLength(29)
    const m = muqattaat(corpus)
    const qaf = m.rows.find((r) => r.surah === 50)!.stats[0]
    expect(qaf.letter).toBe('ق')
    expect(qaf.ratio).toBeGreaterThan(1)
    expect(m.cases).toBe(m.rows.reduce((n, r) => n + r.stats.length, 0))
  })
})
