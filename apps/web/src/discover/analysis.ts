// Discover: exploratory patterns, each with a baseline so a pattern can be judged against chance.
import type { ControlPair } from '../engine/chance'
import { normalize } from '../engine/text'
import type { Corpus, Recipe, Word } from '../engine/types'

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function memo<T>(fn: (c: Corpus) => T): (c: Corpus) => T {
  const m = new WeakMap<Corpus, T>()
  return (c) => {
    if (!m.has(c)) m.set(c, fn(c))
    return m.get(c)!
  }
}

const key = (lemma: string) => lemma.normalize('NFD')
/** Written letters only, with hamza-on-alif forms counted as alif. */
export const letters = (token: string) => normalize(token).replace(/[أإآ]/g, 'ا').replace(/[^\u0621-\u064A]/g, '')

function ayahTokens(text: string, prefix: number): string[] {
  return text.split(' ').slice(prefix)
}

// ---------- 1. Word pairs under many recipes ----------

/** 12 recipes: number (any, singular, plural) × attached pronouns (on, off) × prefixes (any, none). The first is the default. */
export const PAIR_RECIPES: { id: string; recipe: Partial<Recipe> }[] = (['any', 'S', 'P'] as const).flatMap((n) =>
  [true, false].flatMap((pron) =>
    (['any', 'none'] as const).map((pre) => ({
      id: `${n}/${pron ? 'pron' : 'nopron'}/${pre}`,
      recipe: { number: n === 'any' ? 'any' : [n], allowSuffixPronouns: pron, allowPrefixes: pre === 'any' ? 'any' : [] } as Partial<Recipe>,
    })),
  ),
)

/** Same inclusion rules as the recipe engine for the three dimensions above. */
function includedIn(w: Word, r: Partial<Recipe>): boolean {
  if (r.number && r.number !== 'any' && (w.number === null || !r.number.includes(w.number))) return false
  if (r.allowSuffixPronouns === false && w.suffixTags.includes('PRON')) return false
  if (Array.isArray(r.allowPrefixes) && w.prefixTags.some((t) => !(r.allowPrefixes as string[]).includes(t))) return false
  return true
}

/** Count of every lemma under every pair recipe, in one pass. */
export const lemmaRecipeCounts = memo((corpus: Corpus) => {
  const out = new Map<string, number[]>()
  for (const w of corpus.words) {
    if (!w.lemma) continue
    const k = key(w.lemma)
    let row = out.get(k)
    if (!row) out.set(k, (row = PAIR_RECIPES.map(() => 0)))
    for (let i = 0; i < PAIR_RECIPES.length; i++) if (includedIn(w, PAIR_RECIPES[i].recipe)) row[i]++
  }
  return out
})

export interface PairRow {
  pair: ControlPair
  counts: [number, number][]
  /** Recipes under which both counts are equal and non-zero. */
  equalIn: number
}

export function scanPairs(corpus: Corpus, pairs: ControlPair[]) {
  const table = lemmaRecipeCounts(corpus)
  const none = PAIR_RECIPES.map(() => 0)
  const rows: PairRow[] = pairs.map((pair) => {
    const a = table.get(key(pair.a)) ?? none
    const b = table.get(key(pair.b)) ?? none
    const counts = PAIR_RECIPES.map((_, i) => [a[i], b[i]] as [number, number])
    return { pair, counts, equalIn: counts.filter(([x, y]) => x === y && x > 0).length }
  })
  return {
    rows,
    equalDefault: rows.filter((r) => r.counts[0][0] === r.counts[0][1]).length,
    equalSome: rows.filter((r) => r.equalIn > 0).length,
  }
}

/**
 * Baseline: all pairs of lemmas that occur at least `min` times with default counts within a factor of 2
 * (comparable, like the control pairs). Share equal under the default recipe, and under at least one of the 12.
 */
export const randomPairBaseline = memo((corpus: Corpus) => {
  const min = 10
  const rows = [...lemmaRecipeCounts(corpus).values()].filter((r) => r[0] >= min).sort((a, b) => a[0] - b[0])
  let pairs = 0
  let equalDefault = 0
  let equalSome = 0
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length && rows[j][0] <= 2 * rows[i][0]; j++) {
      pairs++
      if (rows[i][0] === rows[j][0]) equalDefault++
      if (rows[i].some((c, k) => c > 0 && c === rows[j][k])) equalSome++
    }
  }
  return { pairs, equalDefault: equalDefault / pairs, equalSome: equalSome / pairs, min }
})

// ---------- 2. Verse-ending rhyme ----------

export interface RhymeSurah {
  surah: number
  endings: string[]
  top: string
  share: number
  /** Share of consecutive verses with the same final letter. */
  sameNext: number
  /** Expected share if the same endings were in random order (exact). */
  sameNextShuffled: number
}

function sorted(m: Map<string, number>): [string, number][] {
  return [...m.entries()].sort((a, b) => b[1] - a[1])
}

export const rhyme = memo((corpus: Corpus) => {
  const bySurah = new Map<number, string[]>()
  const verseFinal = new Map<string, number>()
  const wordFinal = new Map<string, number>()
  for (const a of corpus.ayahs) {
    const toks = ayahTokens(a.text, a.basmalaPrefixWords).map(letters).filter(Boolean)
    if (!toks.length) continue
    const end = toks[toks.length - 1].slice(-1)
    verseFinal.set(end, (verseFinal.get(end) ?? 0) + 1)
    for (const t of toks.slice(0, -1)) wordFinal.set(t.slice(-1), (wordFinal.get(t.slice(-1)) ?? 0) + 1)
    if (!bySurah.has(a.surah)) bySurah.set(a.surah, [])
    bySurah.get(a.surah)!.push(end)
  }
  let pairs = 0
  let same = 0
  let sameShuffled = 0
  const surahs: RhymeSurah[] = [...bySurah.entries()].map(([surah, endings]) => {
    const freq = new Map<string, number>()
    for (const e of endings) freq.set(e, (freq.get(e) ?? 0) + 1)
    const [top, topN] = sorted(freq)[0]
    const n = endings.length
    let s = 0
    for (let i = 1; i < n; i++) if (endings[i] === endings[i - 1]) s++
    const shuffled = n > 1 ? [...freq.values()].reduce((acc, c) => acc + c * (c - 1), 0) / (n * (n - 1)) : 0
    pairs += n - 1
    same += s
    sameShuffled += shuffled * (n - 1)
    return { surah, endings, top, share: topN / n, sameNext: n > 1 ? s / (n - 1) : 0, sameNextShuffled: shuffled }
  })
  const total = (m: Map<string, number>) => [...m.values()].reduce((a, b) => a + b, 0)
  return {
    surahs,
    verseFinal: sorted(verseFinal).map(([l, n]) => ({ letter: l, share: n / total(verseFinal) })),
    wordFinal: new Map(sorted(wordFinal).map(([l, n]) => [l, n / total(wordFinal)])),
    sameNext: same / pairs,
    sameNextShuffled: sameShuffled / pairs,
  }
})

// ---------- 3. Ring structure (verse i vs verse n+1−i) ----------

/** Lemmas of nouns and verbs per verse, by surah. */
export const verseLemmaSets = memo((corpus: Corpus) => {
  const out = new Map<number, Set<string>[]>()
  for (const s of corpus.surahs) out.set(s.id, Array.from({ length: s.ayahCount }, () => new Set<string>()))
  for (const w of corpus.words) if (w.lemma && (w.pos === 'N' || w.pos === 'V')) out.get(w.surah)?.[w.ayah - 1]?.add(key(w.lemma))
  return out
})

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size && !b.size) return 0
  const [small, big] = a.size <= b.size ? [a, b] : [b, a]
  let inter = 0
  for (const x of small) if (big.has(x)) inter++
  return inter / (a.size + b.size - inter)
}

export function ringScore(sets: Set<string>[], order?: number[]): number {
  const n = sets.length
  const at = (i: number) => sets[order ? order[i] : i]
  let sum = 0
  const half = Math.floor(n / 2)
  for (let i = 0; i < half; i++) sum += jaccard(at(i), at(n - 1 - i))
  return half ? sum / half : 0
}

export interface RingResult {
  observed: number
  mean: number
  lo: number
  hi: number
  /** Share of shuffled orders scoring at least as high (with +1 correction). */
  p: number
}

export const RING_TRIALS = 200

export function ringTest(sets: Set<string>[], seed = 1, trials = RING_TRIALS): RingResult {
  const rnd = mulberry32(seed)
  const observed = ringScore(sets)
  const idx = sets.map((_, i) => i)
  const scores: number[] = []
  for (let t = 0; t < trials; t++) {
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1))
      ;[idx[i], idx[j]] = [idx[j], idx[i]]
    }
    scores.push(ringScore(sets, idx))
  }
  scores.sort((a, b) => a - b)
  const ge = scores.filter((s) => s >= observed).length
  return {
    observed,
    mean: scores.reduce((a, b) => a + b, 0) / trials,
    lo: scores[Math.floor(trials * 0.025)],
    hi: scores[Math.ceil(trials * 0.975) - 1],
    p: (ge + 1) / (trials + 1),
  }
}

export const RING_MIN_VERSES = 6

export const ringAll = memo((corpus: Corpus) => {
  const sets = verseLemmaSets(corpus)
  const rows = corpus.surahs
    .filter((s) => s.ayahCount >= RING_MIN_VERSES)
    .map((s) => ({ surah: s.id, verses: s.ayahCount, ...ringTest(sets.get(s.id)!, s.id) }))
  return { rows, above: rows.filter((r) => r.p <= 0.05).length }
})

// ---------- 4. Adjacent-surah similarity ----------

export const surahSimilarity = memo((corpus: Corpus) => {
  const n = corpus.surahs.length
  const sets = corpus.surahs.map(() => new Set<string>())
  for (const w of corpus.words) if (w.lemma && (w.pos === 'N' || w.pos === 'V')) sets[w.surah - 1].add(key(w.lemma))
  const sim = new Float64Array(n * n)
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const v = jaccard(sets[i], sets[j])
      sim[i * n + j] = v
      sim[j * n + i] = v
    }
  const at = (i: number, j: number) => sim[i * n + j]
  const meanAt = (d: number) => {
    let s = 0
    for (let i = 0; i + d < n; i++) s += at(i, i + d)
    return s / (n - d)
  }
  let all = 0
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) all += at(i, j)
  const adjacent = Array.from({ length: n - 1 }, (_, i) => at(i, i + 1))
  // For surah k: share of the other surahs that are less similar to k than k+1 is.
  const percentile = adjacent.map((v, i) => {
    let below = 0
    for (let j = 0; j < n; j++) if (j !== i && j !== i + 1 && at(i, j) < v) below++
    return below / (n - 2)
  })
  // Same, but only against surahs with a vocabulary size within ±25% of surah k+1 (controls for length).
  const sizes = sets.map((s) => s.size)
  const percentileSized = adjacent.map((v, i) => {
    let below = 0
    let m = 0
    for (let j = 0; j < n; j++) {
      if (j === i || j === i + 1 || sizes[j] < sizes[i + 1] * 0.8 || sizes[j] > sizes[i + 1] * 1.25) continue
      m++
      if (at(i, j) < v) below++
    }
    return m ? below / m : null
  })
  const mean = (xs: (number | null)[]) => {
    const v = xs.filter((x): x is number => x !== null)
    return v.reduce((a, b) => a + b, 0) / v.length
  }
  return {
    adjacent,
    meanPercentile: mean(percentile),
    meanPercentileSized: mean(percentileSized),
    byDistance: [1, 2, 3, 5, 10, 20, 50].map((d) => ({ d, mean: meanAt(d) })),
    allPairs: all / ((n * (n - 1)) / 2),
  }
})

// ---------- 5. Muqatta'at letters ----------

export const MUQATTAAT: [number, string][] = [
  [2, 'الم'], [3, 'الم'], [7, 'المص'], [10, 'الر'], [11, 'الر'], [12, 'الر'], [13, 'المر'], [14, 'الر'], [15, 'الر'],
  [19, 'كهيعص'], [20, 'طه'], [26, 'طسم'], [27, 'طس'], [28, 'طسم'], [29, 'الم'], [30, 'الم'], [31, 'الم'], [32, 'الم'],
  [36, 'يس'], [38, 'ص'], [40, 'حم'], [41, 'حم'], [42, 'حمعسق'], [43, 'حم'], [44, 'حم'], [45, 'حم'], [46, 'حم'], [50, 'ق'], [68, 'ن'],
]

export const surahLetterCounts = memo((corpus: Corpus) => {
  const counts = corpus.surahs.map(() => new Map<string, number>())
  const totals = corpus.surahs.map(() => 0)
  for (const a of corpus.ayahs)
    for (const t of ayahTokens(a.text, a.basmalaPrefixWords))
      for (const ch of letters(t)) {
        const m = counts[a.surah - 1]
        m.set(ch, (m.get(ch) ?? 0) + 1)
        totals[a.surah - 1]++
      }
  return { counts, totals }
})

export interface LetterStat {
  letter: string
  shareSurah: number
  shareQuran: number
  ratio: number
  /** 1 = this surah has the highest share of the letter among all 114. */
  rank: number
}

export const muqattaat = memo((corpus: Corpus) => {
  const { counts, totals } = surahLetterCounts(corpus)
  const grand = totals.reduce((a, b) => a + b, 0)
  const quranShare = (l: string) => counts.reduce((s, m) => s + (m.get(l) ?? 0), 0) / grand
  const share = (i: number, l: string) => (counts[i].get(l) ?? 0) / totals[i]
  const rows = MUQATTAAT.map(([surah, initials]) => ({
    surah,
    letters: initials,
    stats: [...new Set(initials)].map((letter): LetterStat => {
      const own = share(surah - 1, letter)
      const q = quranShare(letter)
      return { letter, shareSurah: own, shareQuran: q, ratio: own / q, rank: 1 + totals.filter((_, i) => share(i, letter) > own).length }
    }),
  }))
  const cases = rows.flatMap((r) => r.stats)
  const ranks = cases.map((c) => c.rank).sort((a, b) => a - b)
  return {
    rows,
    cases: cases.length,
    aboveAverage: cases.filter((c) => c.ratio > 1).length,
    medianRank: ranks[Math.floor(ranks.length / 2)],
    surahCount: totals.length,
  }
})
