// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { evaluate } from './arith'
import { divisibleChance } from './chance'
import { evaluateClaim } from './claims'
import { gravity, matchingSignificantDigits, planck } from './formulas'
import { runRecipe } from './recipe'
import { letterPosition } from './text'
import { loadClaims, loadControlPairs, loadCorpus } from './testData'
import type { Recipe, Verdict } from './types'

const corpus = loadCorpus()
const YAWM = 'يَوْم'
const count = (r: Partial<Recipe>) => runRecipe(corpus, r).count

describe('safe arithmetic', () => {
  it('evaluates numbers, operators, functions and constants', () => {
    expect(evaluate('1+142+3+6')).toBe(152)
    expect(evaluate('2*(3+4)^2')).toBe(98)
    expect(evaluate('-3+5')).toBe(2)
    expect(evaluate('ln(e)')).toBeCloseTo(1)
    expect(evaluate('phi')).toBeCloseTo(1.6180339887)
  })

  it('rejects anything else', () => {
    expect(() => evaluate('alert(1)')).toThrow()
    expect(() => evaluate('1+')).toThrow()
    expect(() => evaluate('1;2')).toThrow()
  })
})

describe('recipe engine', () => {
  const singular: Partial<Recipe> = { target: YAWM, number: ['S'] }

  it('reproduces the spike yawm recipes', () => {
    expect(count(singular)).toBe(445)
    expect(count({ ...singular, includeCompounds: false })).toBe(375)
    expect(count({ ...singular, includeCompounds: false, allowSuffixPronouns: false })).toBe(365)
    expect(count({ ...singular, includeCompounds: false, allowSuffixPronouns: false, allowPrefixes: [] })).toBe(233)
  })

  it('combines the pronoun and compound toggles independently (yawm, singular)', () => {
    // 445 singular yawm = 365 plain + 70 يومئذ compounds + 10 with pronoun suffixes
    const grid = (pronouns: boolean, compounds: boolean) =>
      count({ ...singular, allowSuffixPronouns: pronouns, includeCompounds: compounds })
    expect(grid(false, false)).toBe(365)
    expect(grid(false, true)).toBe(435)
    expect(grid(true, false)).toBe(375)
    expect(grid(true, true)).toBe(445)
  })

  it('filters by grammatical number', () => {
    expect(count({ target: YAWM, number: ['P'] })).toBe(27)
    expect(count({ target: YAWM, number: ['D', 'P'] })).toBe(30)
    expect(count({ target: YAWM })).toBe(475)
  })

  it('allows the article only', () => {
    expect(count({ ...singular, includeCompounds: false, allowSuffixPronouns: false, allowPrefixes: ['DET'] })).toBe(274)
  })

  it('reproduces the spike Allah counts and the Basmala 1:1 toggle', () => {
    expect(count({ target: 'اللَّه' })).toBe(2699)
    expect(count({ target: 'اللَّه', includeBasmala11: false })).toBe(2698)
  })

  it('matches lemmas exactly, so vowels distinguish words', () => {
    expect(count({ target: 'مَلَك' })).toBe(88)
    expect(count({ target: 'مَلِك' })).toBeGreaterThan(0)
  })

  it('filters by gender, scope, part of speech and unit', () => {
    expect(count({ target: 'آخِر', gender: ['F'] })).toBe(115)
    expect(count({ target: YAWM, surahs: [1, 1] })).toBe(1)
    expect(count({ target: YAWM, pos: ['V'] })).toBe(0)
    expect(count({ unit: 'root', target: 'نفع' })).toBe(50)
    expect(count({ unit: 'stem', target: 'اسم', allowSuffixPronouns: false })).toBe(19)
  })

  it('lists every candidate with the reasons it was excluded', () => {
    const r = runRecipe(corpus, { ...singular, includeCompounds: false, allowSuffixPronouns: false })
    expect(r.occurrences.filter((o) => o.included)).toHaveLength(r.count)
    expect(r.occurrences.filter((o) => !o.included).every((o) => o.reasons.length > 0)).toBe(true)
    expect(r.occurrences.some((o) => o.reasons.includes('compound'))).toBe(true)
    expect(r.occurrences.some((o) => o.reasons.includes('suffix_pronoun'))).toBe(true)
    expect(r.occurrences.some((o) => o.reasons.includes('number'))).toBe(true)
  })
})

describe('formulas', () => {
  it('recomputes G and h from the data', () => {
    expect(gravity(corpus) / 6.67407458345e-11).toBeCloseTo(1, 9)
    expect(planck(corpus) / 6.6260880987518e-34).toBeCloseTo(1, 9)
  })

  it('counts matching significant figures', () => {
    expect(matchingSignificantDigits(6.67407458345e-11, 6.67408e-11)).toBe(5)
    expect(matchingSignificantDigits(6.6260880987518e-34, 6.62607015e-34)).toBe(5)
    expect(matchingSignificantDigits(1.5, 15)).toBe(0)
  })

  it('places lam at 23 (hijaai) and 12 (abjad)', () => {
    expect(letterPosition('ل', 'hijaai')).toBe(23)
    expect(letterPosition('ل', 'abjad')).toBe(12)
  })
})

describe('chance meter', () => {
  it('gives the divisibility baseline and the chance over several attempts', () => {
    expect(divisibleChance(19)).toMatchObject({ probability: 1 / 19 })
    const r = divisibleChance(19, 13)
    expect(r.type === 'divisible' && r.probabilityAny).toBeCloseTo(0.5, 1)
  })

  it('uses control pairs that all exist in the data', () => {
    for (const p of loadControlPairs()) {
      expect(count({ target: p.a }), p.a).toBeGreaterThan(0)
      expect(count({ target: p.b }), p.b).toBeGreaterThan(0)
    }
  })
})

describe('claim registry', () => {
  const claims = loadClaims()
  const pairs = loadControlPairs()
  const expected: Record<string, Verdict> = {
    'art-114-chapters': 'reproduced',
    'art-6346-verses': 'source_conflict',
    'art-allah-2698': 'recipe_dependent',
    'art-basmala-19-letters': 'reproduced',
    'art-ism-19': 'recipe_dependent',
    'art-rahman-57': 'recipe_dependent',
    'art-rahim-114': 'recipe_dependent',
    'art-basmala-factors': 'reproduced',
    'art-basmala-114': 'reproduced',
    'art-9-to-27': 'recipe_dependent',
    'art-27-30-57': 'reproduced',
    'art-1974': 'source_conflict',
    'art-yawm-365': 'recipe_dependent',
    'art-shahr-12': 'recipe_dependent',
    'art-ayyam-30': 'recipe_dependent',
    'art-pair-life-death': 'not_reproduced',
    'art-pair-dunya-akhira': 'recipe_dependent',
    'art-pair-angels-devils': 'recipe_dependent',
    'art-pair-man-woman': 'recipe_dependent',
    'art-pair-wish-fear': 'not_reproduced',
    'art-pair-good-bad-deeds': 'not_reproduced',
    'art-pair-benefit-corruption': 'recipe_dependent',
    'art-112-symmetry': 'reproduced',
    'art-112-lam-23': 'recipe_dependent',
    'art-chromosomes': 'needs_external_check',
    'math-corpus-stats': 'not_reproduced',
    'math-basmala-112': 'reproduced',
    'math-surah-names': 'not_reproduced',
    'math-table4-row99': 'recipe_dependent',
    'math-golden-ratio': 'reproduced',
    'math-verse-3854': 'reproduced',
    'math-333667': 'reproduced',
    'math-ln-q333667': 'reproduced',
    'math-solar-year': 'reproduced',
    'math-gravity': 'reproduced',
    'math-planck': 'reproduced',
    'math-speed-of-light': 'reproduced',
    'twf-allah-2806': 'source_conflict',
    'twf-allah-alignment': 'needs_external_check',
    'web-sirius-861': 'not_reproduced',
    'web-sirius-radius': 'reproduced',
    'web-tariq-root': 'reproduced',
  }

  it('has unique ids and covers every expected claim', () => {
    const ids = claims.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect([...ids].sort()).toEqual(Object.keys(expected).sort())
  })

  it('has Malay, English and Arabic for every localized string', () => {
    const missing: string[] = []
    const walk = (o: unknown, path: string) => {
      if (Array.isArray(o)) o.forEach((v, i) => walk(v, `${path}[${i}]`))
      else if (o && typeof o === 'object') {
        const r = o as Record<string, unknown>
        if (typeof r.en === 'string' && 'ms' in r) {
          if (!r.ms || !r.ar) missing.push(path)
        } else Object.entries(r).forEach(([k, v]) => walk(v, `${path}.${k}`))
      }
    }
    walk(claims, 'claims')
    walk(pairs, 'pairs')
    expect(missing).toEqual([])
  })

  it.each(claims.map((c) => [c.id, c] as const))('%s produces its verdict and evidence', (id, claim) => {
    const r = evaluateClaim(corpus, claim, pairs)
    expect(r.verdict).toBe(expected[id])
    for (const check of r.checks.filter((c) => c.type === 'count')) {
      expect(check.occurrences?.length).toBeGreaterThan(0)
    }
    if (claim.declared) expect(claim.declared.reason.ms && claim.declared.reason.en).toBeTruthy()
    expect(claim.quote.length).toBeGreaterThan(10)
  })

  it('flags overstated precision for G and h automatically', () => {
    for (const id of ['math-gravity', 'math-planck']) {
      const r = evaluateClaim(corpus, claims.find((c) => c.id === id)!, pairs)
      expect(r.flags.some((f) => f.flag === 'overstated_precision' && f.auto)).toBe(true)
    }
  })

  it('reports how many control pairs balance', () => {
    const r = evaluateClaim(corpus, claims.find((c) => c.id === 'art-pair-man-woman')!, pairs)
    expect(r.chance.type).toBe('pair_balance')
    if (r.chance.type === 'pair_balance') {
      expect(r.chance.total).toBe(pairs.length)
      expect(r.chance.balanced).toBeLessThan(r.chance.total)
    }
  })
})
