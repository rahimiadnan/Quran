// Word-to-word distance scanner: distances between two words under explicit counting rules,
// plus baselines (how many other word pairs give the same number; how many ratios land near a value).
import { skeletonLetters } from './text'
import type { Corpus } from './types'

export interface ScanToken {
  surah: number
  ayah: number
  /** 1-based position in the verse, after any unnumbered Basmala prefix; 0 for prefix tokens. */
  word: number
  text: string
  /** 0-based global verse index. */
  verse: number
  basmala: boolean
}

export type Position = 'between' | 'start' | 'inclusive'
export type DistanceUnit = 'letters' | 'words' | 'verses'

export interface DistanceRecipe {
  /** between = strictly between the words; start = first letter of A to first letter of B; inclusive = both words included. */
  position: Position
  /** Count each space between words as one character. */
  spaces: boolean
  /** Count small letters (dagger alif ٰ, small waw ۥ, small ya ۦ) as letters, closer to standard spelling. */
  small: boolean
  /** Keep the unnumbered Basmala at the start of surahs in the text. */
  basmala: boolean
}

export const DEFAULT_DISTANCE: DistanceRecipe = { position: 'start', spaces: false, small: false, basmala: false }

/** All 24 letter recipes, the default first. */
export const LETTER_RECIPES: DistanceRecipe[] = (['start', 'between', 'inclusive'] as const).flatMap((position) =>
  [false, true].flatMap((small) =>
    [false, true].flatMap((spaces) => [false, true].map((basmala) => ({ position, small, spaces, basmala }))),
  ),
)

const SMALL = /[\u0670\u06E5\u06E6]/g

interface Stream {
  tokens: ScanToken[]
  /** prefix[k] = letters before token k. */
  prefix: Int32Array
  /** First token index of each surah (index 0 unused), plus the end. */
  surahStart: Int32Array
}

const streams = new WeakMap<Corpus, Map<string, Stream>>()

export function scanStream(corpus: Corpus, small: boolean, basmala: boolean): Stream {
  let byCorpus = streams.get(corpus)
  if (!byCorpus) streams.set(corpus, (byCorpus = new Map()))
  const k = `${small}/${basmala}`
  let s = byCorpus.get(k)
  if (s) return s
  const tokens: ScanToken[] = []
  const lens: number[] = []
  const surahStart = new Int32Array(corpus.surahs.length + 2)
  corpus.ayahs.forEach((a, verse) => {
    if (a.ayah === 1) surahStart[a.surah] = tokens.length
    a.text.split(' ').forEach((text, i) => {
      const isPrefix = i < a.basmalaPrefixWords
      if (isPrefix && !basmala) return
      tokens.push({ surah: a.surah, ayah: a.ayah, word: isPrefix ? 0 : i - a.basmalaPrefixWords + 1, text, verse, basmala: isPrefix })
      lens.push(skeletonLetters(text).length + (small ? (text.match(SMALL)?.length ?? 0) : 0))
    })
  })
  surahStart[corpus.surahs.length + 1] = tokens.length
  const prefix = new Int32Array(tokens.length + 1)
  for (let i = 0; i < lens.length; i++) prefix[i + 1] = prefix[i] + lens[i]
  s = { tokens, prefix, surahStart }
  byCorpus.set(k, s)
  return s
}

export interface WordRef {
  surah: number
  ayah: number
  word: number
}

export function parseRef(text: string | null | undefined): WordRef | null {
  const m = /^(\d{1,3}):(\d{1,3}):([1-9]\d{0,2})$/.exec(text ?? '')
  return m ? { surah: Number(m[1]), ayah: Number(m[2]), word: Number(m[3]) } : null
}

export const refText = (r: { surah: number; ayah: number; word: number }) => `${r.surah}:${r.ayah}:${r.word}`

export function findToken(s: Stream, ref: WordRef): number {
  let lo = 0
  let hi = s.tokens.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    const t = s.tokens[mid]
    const c = t.surah - ref.surah || t.ayah - ref.ayah || t.word - ref.word
    if (c === 0) return mid
    if (c < 0) lo = mid + 1
    else hi = mid - 1
  }
  return -1
}

/** Distance from token i to token j (i < j) in one stream. */
export function distanceAt(s: Stream, i: number, j: number, unit: DistanceUnit, r: Pick<DistanceRecipe, 'position' | 'spaces'>): number {
  const off = r.position === 'between' ? -1 : r.position === 'inclusive' ? 1 : 0
  if (unit === 'words') return j - i + off
  if (unit === 'verses') return Math.max(0, s.tokens[j].verse - s.tokens[i].verse + off)
  const p = s.prefix
  const letters = r.position === 'between' ? p[j] - p[i + 1] : r.position === 'inclusive' ? p[j + 1] - p[i] : p[j] - p[i]
  return letters + (r.spaces ? j - i : 0)
}

/** Distance between two word references; null if either does not exist. Order does not matter. */
export function wordDistance(corpus: Corpus, a: WordRef, b: WordRef, unit: DistanceUnit, r: DistanceRecipe): number | null {
  const s = scanStream(corpus, r.small, r.basmala)
  let i = findToken(s, a)
  let j = findToken(s, b)
  if (i < 0 || j < 0) return null
  if (i > j) [i, j] = [j, i]
  return distanceAt(s, i, j, unit, r)
}

export interface DistanceRow {
  unit: DistanceUnit
  recipe: DistanceRecipe
  value: number
}

/** Every recipe at once: 24 for letters, 3 for words, 3 for verses. */
export function distanceTable(corpus: Corpus, a: WordRef, b: WordRef): DistanceRow[] | null {
  if (wordDistance(corpus, a, b, 'words', DEFAULT_DISTANCE) === null) return null
  const rows: DistanceRow[] = LETTER_RECIPES.map((recipe) => ({ unit: 'letters', recipe, value: wordDistance(corpus, a, b, 'letters', recipe)! }))
  for (const unit of ['words', 'verses'] as const) {
    for (const position of ['start', 'between', 'inclusive'] as const) {
      const recipe = { ...DEFAULT_DISTANCE, position }
      rows.push({ unit, recipe, value: wordDistance(corpus, a, b, unit, recipe)! })
    }
  }
  return rows
}

export type Scope = number | 'all'

function scopeRange(s: Stream, scope: Scope): [number, number] {
  return scope === 'all' ? [0, s.tokens.length] : [s.surahStart[scope], s.surahStart[scope + 1]]
}

/** Number of word pairs (A before B, both in scope) whose distance is exactly n; with up to `limit` examples. */
export function huntPairs(corpus: Corpus, n: number, unit: DistanceUnit, r: DistanceRecipe, scope: Scope, limit = 0) {
  const s = scanStream(corpus, r.small, r.basmala)
  const [lo, hi] = scopeRange(s, scope)
  const examples: [ScanToken, ScanToken][] = []
  let count = 0
  for (let i = lo; i < hi - 1; i++) {
    // Distance grows with j (every token has at least one letter), so binary search finds the only candidate.
    let a = i + 1
    let b = hi - 1
    while (a < b) {
      const mid = (a + b) >> 1
      if (distanceAt(s, i, mid, unit, r) < n) a = mid + 1
      else b = mid
    }
    if (distanceAt(s, i, a, unit, r) === n) {
      if (unit === 'verses') {
        let j = a
        while (j < hi && distanceAt(s, i, j, unit, r) === n) {
          if (examples.length < limit) examples.push([s.tokens[i], s.tokens[j]])
          count++
          j++
        }
      } else {
        if (examples.length < limit) examples.push([s.tokens[i], s.tokens[a]])
        count++
      }
    }
  }
  const tokens = hi - lo
  return { count, examples, tokens, pairs: (tokens * (tokens - 1)) / 2 }
}

/** Counts for the neighbouring numbers n−k … n+k (excluding n): what a "random" target would find. */
export function huntNeighbours(corpus: Corpus, n: number, unit: DistanceUnit, r: DistanceRecipe, scope: Scope, k = 10) {
  const counts: { n: number; count: number }[] = []
  for (let m = Math.max(1, n - k); m <= n + k; m++) if (m !== n) counts.push({ n: m, count: huntPairs(corpus, m, unit, r, scope).count })
  const mean = counts.reduce((x, c) => x + c.count, 0) / Math.max(1, counts.length)
  return { counts, mean, withHit: counts.filter((c) => c.count > 0).length }
}

// ---------- Ratios ----------

export type RatioSet = 'surah' | 'ayahs' | 'words'

export function ratioValues(corpus: Corpus, set: RatioSet): number[] {
  if (set === 'surah') return corpus.surahs.map((s) => s.id)
  if (set === 'ayahs') return corpus.surahs.map((s) => s.ayahCount)
  const words = corpus.surahs.map(() => 0)
  for (const w of corpus.words) words[w.surah - 1]++
  return words
}

export interface RatioHit {
  /** Surah numbers whose values form the ratio a/b. */
  a: number
  b: number
  ratio: number
}

const relErr = (x: number, target: number) => Math.abs(x / target - 1)

/** Ordered pairs of different surahs whose values' ratio is within relTol of target, closest first. */
export function ratioHits(corpus: Corpus, target: number, relTol: number, set: RatioSet) {
  const v = ratioValues(corpus, set)
  const hits: RatioHit[] = []
  const all: number[] = []
  for (let a = 0; a < v.length; a++) {
    for (let b = 0; b < v.length; b++) {
      if (a === b) continue
      const ratio = v[a] / v[b]
      all.push(ratio)
      if (relErr(ratio, target) <= relTol) hits.push({ a: a + 1, b: b + 1, ratio })
    }
  }
  hits.sort((x, y) => relErr(x.ratio, target) - relErr(y.ratio, target))
  // Baseline: 400 targets spread evenly over ±20% around the target. How many find a match too?
  all.sort((x, y) => x - y)
  let found = 0
  const trials = 400
  for (let k = 0; k < trials; k++) {
    const t = target * (0.8 + (0.4 * k) / (trials - 1))
    let lo = 0
    let hi = all.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (all[mid] < t * (1 - relTol)) lo = mid + 1
      else hi = mid
    }
    if (lo < all.length && all[lo] <= t * (1 + relTol)) found++
  }
  return { hits, total: all.length, randomShare: found / trials }
}
