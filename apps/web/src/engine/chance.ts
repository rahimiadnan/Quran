import { huntNeighbours, huntPairs, ratioHits, type RatioHit, type RatioSet } from './distance'
import { gravity, lnDigits, q114Digits } from './formulas'
import { runRecipe } from './recipe'
import type { Chance, Check, Corpus, Localized, Recipe } from './types'

export interface ControlPair {
  a: string
  b: string
  label: Localized
}

export type ChanceResult =
  | { type: 'divisible'; by: number; probability: number; attempts?: number; probabilityAny?: number }
  | {
      type: 'pair_balance'
      balanced: number
      total: number
      share: number
      pairs: { a: string; b: string; countA: number; countB: number }[]
    }
  | { type: 'recipe_spread'; values: number[]; distinct: number }
  | { type: 'sensitivity_g'; cases: { label: string; value: number; relChange: number }[] }
  | { type: 'distance_hits'; value: number; scope: number | 'all'; count: number; tokens: number; neighbourMean: number }
  | { type: 'ratio_hits'; target: number; relTolerance: number; set: RatioSet; hits: RatioHit[]; total: number; randomShare: number }
  | { type: 'none'; reason: Localized }

export function divisibleChance(by: number, attempts?: number): ChanceResult {
  const probability = 1 / by
  return attempts
    ? { type: 'divisible', by, probability, attempts, probabilityAny: 1 - (1 - probability) ** attempts }
    : { type: 'divisible', by, probability }
}

/** Share of a control set of related word pairs whose counts are equal under the same recipe. */
export function pairBalanceChance(corpus: Corpus, recipe: Partial<Recipe>, pairs: ControlPair[]): ChanceResult {
  const rows = pairs.map((p) => ({
    a: p.a,
    b: p.b,
    countA: runRecipe(corpus, { ...recipe, target: p.a }).count,
    countB: runRecipe(corpus, { ...recipe, target: p.b }).count,
  }))
  const balanced = rows.filter((r) => r.countA === r.countB).length
  return { type: 'pair_balance', balanced, total: rows.length, share: balanced / rows.length, pairs: rows }
}

/** How much G (MATH eq. 31) moves when one input changes slightly. */
export function gravitySensitivity(corpus: Corpus): ChanceResult {
  const base = gravity(corpus)
  const surah2Plus1 = q114Digits({ ...corpus, surahs: corpus.surahs.map((s) => (s.id === 2 ? { ...s, ayahCount: s.ayahCount + 1 } : s)) })
  const cases = [
    { label: 'exponent 27', value: gravity(corpus, { exponent: 27 }) },
    { label: 'exponent 29', value: gravity(corpus, { exponent: 29 }) },
    { label: 'surah 2 with 287 verses', value: gravity(corpus, { lnQ114: lnDigits(surah2Plus1) }) },
  ]
  return { type: 'sensitivity_g', cases: cases.map((c) => ({ ...c, relChange: c.value / base - 1 })) }
}

export function computeChance(corpus: Corpus, chance: Chance, pairs: ControlPair[], spread: number[], checks: Check[] = []): ChanceResult {
  switch (chance.type) {
    case 'distance_hits': {
      const d = checks.find((c) => c.type === 'word_distance')
      const unit = d?.type === 'word_distance' ? d.unit : 'letters'
      const recipe = d?.type === 'word_distance' ? d : { position: 'start' as const, spaces: false, small: false, basmala: false }
      const hunt = huntPairs(corpus, chance.value, unit, recipe, chance.scope)
      const near = huntNeighbours(corpus, chance.value, unit, recipe, chance.scope)
      return { type: 'distance_hits', value: chance.value, scope: chance.scope, count: hunt.count, tokens: hunt.tokens, neighbourMean: near.mean }
    }
    case 'ratio_hits': {
      const r = ratioHits(corpus, chance.target, chance.relTolerance, chance.set)
      return { type: 'ratio_hits', target: chance.target, relTolerance: chance.relTolerance, set: chance.set, hits: r.hits, total: r.total, randomShare: r.randomShare }
    }
    case 'divisible':
      return divisibleChance(chance.by, chance.attempts)
    case 'pair_balance':
      return pairBalanceChance(corpus, chance.recipe, pairs)
    case 'recipe_spread':
      return { type: 'recipe_spread', values: spread, distinct: new Set(spread).size }
    case 'sensitivity_g':
      return gravitySensitivity(corpus)
    case 'none':
      return { type: 'none', reason: chance.reason }
  }
}
