export type GramNumber = 'S' | 'D' | 'P'

export interface Word {
  index: number
  surah: number
  ayah: number
  word: number
  form: string
  pos: string
  lemma: string | null
  root: string | null
  number: GramNumber | null
  gender: 'M' | 'F' | null
  prefixTags: string[]
  stem: string
  suffixes: string[]
  suffixTags: string[]
}

export interface Ayah {
  surah: number
  ayah: number
  basmalaPrefixWords: number
  text: string
}

export interface Surah {
  id: number
  nameAr: string
  nameTranslit: string
  nameEn: string
  type: string
  ayahCount: number
}

export interface Corpus {
  surahs: Surah[]
  ayahs: Ayah[]
  words: Word[]
  layoutPages: number
}

/** Counting rules. Every field is explicit so the recipe can be shown to users and encoded in a permalink. */
export interface Recipe {
  unit: 'lemma' | 'root' | 'stem' | 'surface'
  target: string
  pos: string[] | 'any'
  number: GramNumber[] | 'any'
  gender: ('M' | 'F')[] | 'any'
  /** Allowed prefix tags (QAC), e.g. ["DET"] for the article only; [] for none. */
  allowPrefixes: string[] | 'any'
  /** Attached pronoun suffixes (QAC tag PRON). */
  allowSuffixPronouns: boolean
  /** Compounds with إذ such as يومئذ (QAC suffix tag T). */
  includeCompounds: boolean
  includeBasmala11: boolean
  surahs: [number, number]
}

export type ExclusionReason =
  | 'pos'
  | 'number'
  | 'gender'
  | 'prefix'
  | 'suffix_pronoun'
  | 'compound'
  | 'basmala_1_1'
  | 'scope'

export interface Occurrence {
  ref: string
  surah: number
  ayah: number
  word: number
  form: string
  included: boolean
  reasons: ExclusionReason[]
}

export interface CountResult {
  count: number
  occurrences: Occurrence[]
}

export type Localized = { ms: string; en: string; ar?: string }

export type CorpusTotal =
  | 'surahs'
  | 'ayahs'
  | 'qac_words'
  | 'tanzil_tokens'
  | 'tanzil_tokens_without_basmala'
  | 'skeleton_letters_qac'
  | 'skeleton_letters_tanzil'
  | 'unnumbered_basmalas'
  | 'layout_pages'
  | 'surah_name_words'
  | 'surah_name_letters'

export interface SymmetryExpectation {
  words: number
  sideWords: number
  sideLetters: number
  middleLetter: string
  lettersAroundMiddle: number
}

export type Check =
  | { type: 'count'; recipe: Partial<Recipe>; expected: number }
  | { type: 'corpus_total'; what: CorpusTotal; expected: number }
  | { type: 'global_ayah'; index: number; expected: string }
  | { type: 'sum_ayah_numbers'; expected: number }
  | { type: 'is_prime'; value: number }
  | { type: 'divisible'; value: number; by: number }
  | { type: 'expr'; expr: string; expected: number; tolerance?: number }
  | { type: 'range_count'; from: number; to: number; inclusive: boolean; expected: number }
  | { type: 'basmala_occurrences'; expected: number }
  | { type: 'surah_symmetry'; surah: number; expected: SymmetryExpectation }
  | { type: 'letter_position'; letter: string; order: 'hijaai' | 'abjad'; expected: number }
  | { type: 'surah_letters'; surah: number; text: 'tanzil' | 'qac'; includeBasmala: boolean; includeName: boolean; expected: number }
  | { type: 'formula_g'; expected: number; relTolerance: number }
  | { type: 'formula_h'; expected: number; relTolerance: number }
  | { type: 'sig_figs'; value: number; reference: number; claimedDigits: number }
  | { type: 'ayah_stats'; surah: number; ayah: number; expected: { words: number; letters: number } }
  | {
      type: 'word_distance'
      /** surah:ayah:word, word = Tanzil token in the verse (after any Basmala prefix). */
      a: string
      b: string
      unit: 'letters' | 'words' | 'verses'
      position: 'between' | 'start' | 'inclusive'
      spaces: boolean
      small: boolean
      basmala: boolean
      expected: number
    }
  | { type: 'word_root'; surah: number; ayah: number; word: number; expected: string }

export interface CheckResult {
  type: Check['type']
  pass: boolean
  value: number | string | boolean
  expected: number | string | boolean
  detail?: Record<string, unknown>
  occurrences?: Occurrence[]
}

export type Verdict =
  | 'reproduced'
  | 'recipe_dependent'
  | 'not_reproduced'
  | 'source_conflict'
  | 'needs_external_check'
  | 'pending'

export type Flag = 'overstated_precision' | 'label_error' | 'data_typo' | 'free_parameter'

export type Chance =
  | { type: 'divisible'; by: number; attempts?: number }
  | { type: 'pair_balance'; recipe: Partial<Recipe> }
  | { type: 'recipe_spread' }
  | { type: 'sensitivity_g' }
  /** How many word pairs in scope are exactly `value` apart under the first word_distance check's recipe. */
  | { type: 'distance_hits'; value: number; scope: number | 'all' }
  /** How many ratios of surah values land within relTolerance of target. */
  | { type: 'ratio_hits'; target: number; relTolerance: number; set: 'surah' | 'ayahs' | 'words' }
  | { type: 'none'; reason: Localized }

export interface Claim {
  id: string
  source: 'ART' | 'MATH' | 'TWF' | 'WEB'
  page?: number
  /** Web address of the source (WEB claims). */
  url?: string
  category: string
  quote: string
  title: Localized
  checks: Check[]
  variants?: { label: Localized; override: Record<string, unknown> }[]
  declared?: { verdict: Verdict; reason: Localized }
  flags?: { flag: Flag; reason: Localized; external?: boolean }[]
  note?: Localized
  chance: Chance
}
