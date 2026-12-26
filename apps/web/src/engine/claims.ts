import { computeChance, type ChanceResult, type ControlPair } from './chance'
import { INFORMATIONAL, runCheck } from './checks'
import type { Check, CheckResult, Claim, Corpus, Flag, Localized, Recipe, Verdict } from './types'

export interface VariantOverride {
  /** Applied to every count check. */
  recipe?: Partial<Recipe>
  /** Applied to the n-th count check (e.g. different roots for each word of a pair). */
  recipes?: (Partial<Recipe> | null)[]
  /** Applied to non-count checks that have these fields (e.g. inclusive, order). */
  params?: Record<string, unknown>
}

export interface ClaimResult {
  id: string
  verdict: Verdict
  flags: { flag: Flag; reason?: Localized; external?: boolean; auto?: boolean }[]
  checks: CheckResult[]
  variants: { label: Localized; checks: CheckResult[]; pass: boolean }[]
  chance: ChanceResult
}

export function applyOverride(checks: Check[], override: VariantOverride): Check[] {
  let countIndex = -1
  return checks.map((check) => {
    if (check.type === 'count') {
      countIndex++
      const each = override.recipes?.[countIndex] ?? {}
      return { ...check, recipe: { ...check.recipe, ...override.recipe, ...each } }
    }
    if (!override.params) return check
    const relevant = Object.fromEntries(Object.entries(override.params).filter(([k]) => k in check))
    return { ...check, ...relevant } as Check
  })
}

function passes(results: CheckResult[]): boolean {
  return results.every((r) => r.pass || INFORMATIONAL.has(r.type))
}

const values = (results: CheckResult[]) => results.map((r) => r.value)

export function evaluateClaim(
  corpus: Corpus,
  claim: Claim,
  pairs: ControlPair[] = [],
  opts: { chance?: boolean } = {},
): ClaimResult {
  const checks = claim.checks.map((c) => runCheck(corpus, c))
  const variants = (claim.variants ?? []).map((v) => {
    const results = applyOverride(claim.checks, v.override as VariantOverride).map((c) => runCheck(corpus, c))
    return { label: v.label, checks: results, pass: passes(results) }
  })
  const mainPass = passes(checks)
  const main = JSON.stringify(values(checks))
  const differs = variants.some((v) => JSON.stringify(values(v.checks)) !== main)

  let verdict: Verdict
  if (claim.declared) verdict = claim.declared.verdict
  else if (mainPass) verdict = differs ? 'recipe_dependent' : 'reproduced'
  else verdict = variants.some((v) => v.pass) ? 'recipe_dependent' : 'not_reproduced'

  const flags: ClaimResult['flags'] = [...(claim.flags ?? [])]
  if (checks.some((r) => r.type === 'sig_figs' && !r.pass) && !flags.some((f) => f.flag === 'overstated_precision')) {
    flags.push({ flag: 'overstated_precision', auto: true })
  }

  const spread = [checks, ...variants.map((v) => v.checks)]
    .map((rs) => rs.find((r) => r.type === 'count')?.value)
    .filter((v): v is number => typeof v === 'number')
  const chance: ChanceResult =
    opts.chance === false
      ? { type: 'none', reason: { ms: '', en: '' } }
      : computeChance(corpus, claim.chance, pairs, spread, claim.checks)
  return { id: claim.id, verdict, flags, checks, variants, chance }
}
