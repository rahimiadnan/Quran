import { normalize } from './text'
import type { Corpus, CountResult, ExclusionReason, Occurrence, Recipe, Word } from './types'

export const DEFAULT_RECIPE: Recipe = {
  unit: 'lemma',
  target: '',
  pos: 'any',
  number: 'any',
  gender: 'any',
  allowPrefixes: 'any',
  allowSuffixPronouns: true,
  includeCompounds: true,
  includeBasmala11: true,
  surahs: [1, 114],
}

export function withDefaults(recipe: Partial<Recipe>): Recipe {
  return { ...DEFAULT_RECIPE, ...recipe }
}

/** Exact lemma comparison: lemmas differ only by vowels (e.g. مَلَك angel vs مَلِك king), so marks are kept. */
function lemmaKey(text: string | null | undefined): string {
  return (text ?? '').normalize('NFD')
}

function unitValue(word: Word, unit: Recipe['unit']): string {
  switch (unit) {
    case 'lemma':
      return lemmaKey(word.lemma)
    case 'root':
      return word.root ?? ''
    case 'stem':
      return normalize(word.stem)
    case 'surface':
      return normalize(word.form)
  }
}

function targetKey(recipe: Recipe): string {
  if (recipe.unit === 'lemma') return lemmaKey(recipe.target)
  return recipe.unit === 'root' ? recipe.target : normalize(recipe.target)
}

function exclusions(word: Word, r: Recipe): ExclusionReason[] {
  const out: ExclusionReason[] = []
  if (r.pos !== 'any' && !r.pos.includes(word.pos)) out.push('pos')
  if (r.number !== 'any' && (word.number === null || !r.number.includes(word.number))) out.push('number')
  if (r.gender !== 'any' && (word.gender === null || !r.gender.includes(word.gender))) out.push('gender')
  if (r.allowPrefixes !== 'any') {
    const allowed = r.allowPrefixes
    if (word.prefixTags.some((t) => !allowed.includes(t))) out.push('prefix')
  }
  if (!r.allowSuffixPronouns && word.suffixTags.includes('PRON')) out.push('suffix_pronoun')
  if (!r.includeCompounds && word.suffixTags.includes('T')) out.push('compound')
  if (!r.includeBasmala11 && word.surah === 1 && word.ayah === 1) out.push('basmala_1_1')
  if (word.surah < r.surahs[0] || word.surah > r.surahs[1]) out.push('scope')
  return out
}

/** Counts words matching the recipe; every candidate word (same unit value) is listed with its reasons. */
export function runRecipe(corpus: Corpus, partial: Partial<Recipe>): CountResult {
  const recipe = withDefaults(partial)
  const target = targetKey(recipe)
  const occurrences: Occurrence[] = []
  for (const w of corpus.words) {
    if (unitValue(w, recipe.unit) !== target) continue
    const reasons = exclusions(w, recipe)
    occurrences.push({
      ref: `${w.surah}:${w.ayah}:${w.word}`,
      surah: w.surah,
      ayah: w.ayah,
      word: w.word,
      form: w.form,
      included: reasons.length === 0,
      reasons,
    })
  }
  return { count: occurrences.filter((o) => o.included).length, occurrences }
}
