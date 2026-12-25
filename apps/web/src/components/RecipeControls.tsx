import { useTranslation } from 'react-i18next'
import type { Recipe } from '../engine'
import type { RecipeOverrides } from '../lib/permalink'
import { Segmented, Toggle } from './ui'

type NumberChoice = 'any' | 'S' | 'P' | 'DP'
type PrefixChoice = 'any' | 'article' | 'none'

function numberChoice(n: Recipe['number']): NumberChoice {
  if (n === 'any') return 'any'
  if (n.length === 1 && n[0] === 'S') return 'S'
  if (n.length === 1 && n[0] === 'P') return 'P'
  return 'DP'
}

function prefixChoice(p: Recipe['allowPrefixes']): PrefixChoice {
  if (p === 'any') return 'any'
  return p.length === 0 ? 'none' : 'article'
}

/** Controls for the user-changeable parts of a recipe. `base` is the claim's own recipe. */
export function RecipeControls({
  base,
  value,
  onChange,
}: {
  base: Recipe
  value: RecipeOverrides
  onChange: (v: RecipeOverrides) => void
}) {
  const { t } = useTranslation()
  const eff = { ...base, ...value }
  const set = (patch: RecipeOverrides) => onChange({ ...value, ...patch })
  return (
    <div className="divide-y divide-white/10">
      <Segmented<NumberChoice>
        label={t('recipe.number')}
        value={numberChoice(eff.number)}
        options={[
          { value: 'any', label: t('recipe.numberAny') },
          { value: 'S', label: t('recipe.S') },
          { value: 'P', label: t('recipe.P') },
          { value: 'DP', label: `${t('recipe.D')} + ${t('recipe.P')}` },
        ]}
        onChange={(v) => set({ number: v === 'any' ? 'any' : v === 'DP' ? ['D', 'P'] : [v] })}
      />
      <Segmented<PrefixChoice>
        label={t('recipe.prefixes')}
        value={prefixChoice(eff.allowPrefixes)}
        options={[
          { value: 'any', label: t('recipe.prefixAny') },
          { value: 'article', label: t('recipe.prefixArticle') },
          { value: 'none', label: t('recipe.prefixNone') },
        ]}
        onChange={(v) => set({ allowPrefixes: v === 'any' ? 'any' : v === 'article' ? ['DET'] : [] })}
      />
      <Toggle label={t('recipe.pronouns')} checked={eff.allowSuffixPronouns} onChange={(v) => set({ allowSuffixPronouns: v })} />
      <Toggle label={t('recipe.compounds')} checked={eff.includeCompounds} onChange={(v) => set({ includeCompounds: v })} />
      <Toggle label={t('recipe.basmala11')} checked={eff.includeBasmala11} onChange={(v) => set({ includeBasmala11: v })} />
    </div>
  )
}
