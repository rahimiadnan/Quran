// Hafazan (memorisation) planner: the daily "triple dose" of new lesson (sabaq),
// recent review (sabqi) and long-term revision (manzil / dor).
import indexFile from '../../../../data/curated/mushaf_index.json'
import type { Corpus } from '../engine/types'

const INDEX = indexFile as unknown as { pages: [number, number][]; lines: number[]; juz: string[] }
const key = (s: number, a: number) => s * 1000 + a
const PAGE_KEYS = INDEX.pages.map(([s, a]) => key(s, a))
const JUZ_KEYS = INDEX.juz.map((r) => {
  const [s, a] = r.split(':').map(Number)
  return key(s, a)
})

function lastAtOrBefore(keys: number[], k: number): number {
  let lo = 0
  let hi = keys.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (keys[mid] <= k) lo = mid
    else hi = mid - 1
  }
  return lo
}

/** Page (1–604, Madani 15-line) on which a verse starts. */
export const pageOf = (surah: number, ayah: number) => lastAtOrBefore(PAGE_KEYS, key(surah, ayah)) + 1
/** Juz (1–30) in which a verse falls. */
export const juzOf = (surah: number, ayah: number) => lastAtOrBefore(JUZ_KEYS, key(surah, ayah)) + 1

export type StartOrder = 'juz30' | 'mushaf'
export const START_ORDERS: StartOrder[] = ['juz30', 'mushaf']

/** Surah order: Juz 30 from An-Nas upwards, then Juz 29, then from Al-Fatihah; or plain mushaf order. */
export function surahOrder(order: StartOrder): number[] {
  const mushaf = Array.from({ length: 114 }, (_, i) => i + 1)
  if (order === 'mushaf') return mushaf
  const juz30 = mushaf.filter((s) => s >= 78).reverse()
  const juz29 = mushaf.filter((s) => s >= 67 && s <= 77).reverse()
  return [...juz30, ...juz29, ...mushaf.filter((s) => s < 67)]
}

export interface Verse {
  surah: number
  ayah: number
  words: number
  /** Estimated lines in the Madani 15-line mushaf: the page's text lines × this verse's share of the page's words. */
  lines: number
}

const verseCache = new WeakMap<Corpus, Verse[]>()

/** Every verse in mushaf order with its estimated line count. */
export function verses(corpus: Corpus): Verse[] {
  const hit = verseCache.get(corpus)
  if (hit) return hit
  const words = new Map<number, number>()
  for (const w of corpus.words) words.set(key(w.surah, w.ayah), (words.get(key(w.surah, w.ayah)) ?? 0) + 1)
  const pageWords = new Array<number>(PAGE_KEYS.length + 1).fill(0)
  const list = corpus.ayahs.map((a) => ({ surah: a.surah, ayah: a.ayah, words: words.get(key(a.surah, a.ayah)) ?? 0, page: pageOf(a.surah, a.ayah) }))
  for (const v of list) pageWords[v.page] += v.words
  const out = list.map((v) => ({ surah: v.surah, ayah: v.ayah, words: v.words, lines: (INDEX.lines[v.page - 1] * v.words) / Math.max(1, pageWords[v.page]) }))
  verseCache.set(corpus, out)
  return out
}

export interface Lesson {
  surah: number
  from: number
  to: number
  lines: number
}

export const lessonRef = (l: Lesson) => (l.from === l.to ? `${l.surah}:${l.from}` : `${l.surah}:${l.from}-${l.to}`)

/**
 * Splits the memorisation path into daily lessons of about `lines` lines.
 * A lesson never splits a verse and never crosses into the next surah.
 */
export function lessons(corpus: Corpus, order: StartOrder, lines: number): Lesson[] {
  const bySurah = new Map<number, Verse[]>()
  for (const v of verses(corpus)) {
    const list = bySurah.get(v.surah)
    if (list) list.push(v)
    else bySurah.set(v.surah, [v])
  }
  const out: Lesson[] = []
  for (const s of surahOrder(order)) {
    let cur: Lesson | null = null
    for (const v of bySurah.get(s) ?? []) {
      if (!cur) cur = { surah: s, from: v.ayah, to: v.ayah, lines: 0 }
      cur.to = v.ayah
      cur.lines += v.lines
      if (cur.lines >= lines - 0.25) {
        out.push(cur)
        cur = null
      }
    }
    if (cur) {
      // A short tail (under half a lesson) joins the previous lesson of the same surah.
      const prev = out[out.length - 1]
      if (prev && prev.surah === s && cur.lines < lines / 2) {
        prev.to = cur.to
        prev.lines += cur.lines
      } else out.push(cur)
    }
  }
  return out
}

export interface Progress {
  /** Lessons completed (new memorisation). */
  done: number
  /** Days on which the full session was completed; drives the revision rotation. */
  days: number
  /** Local day number of the last completed session. */
  last: number | null
}

export const EMPTY_PROGRESS: Progress = { done: 0, days: 0, last: null }

export interface Session {
  sabaq: Lesson | null
  sabqi: Lesson[]
  manzil: Lesson[]
  /** Part of the revision cycle for today (1-based) and the cycle length in days. */
  manzilPart: number
  manzilParts: number
}

/** Today's three blocks: the next lesson, the last `recent` lessons, and one slice of all older lessons. */
export function session(all: Lesson[], p: Progress, recent = 7, cycleDays = 7): Session {
  const done = Math.min(p.done, all.length)
  const sabqi = all.slice(Math.max(0, done - recent), done)
  const older = all.slice(0, Math.max(0, done - recent))
  const parts = Math.max(1, Math.min(cycleDays, older.length))
  const part = p.days % parts
  // Even boundaries, so every day of the cycle gets a non-empty slice.
  const start = Math.floor((part * older.length) / parts)
  const end = Math.floor(((part + 1) * older.length) / parts)
  return { sabaq: all[done] ?? null, sabqi, manzil: older.slice(start, end), manzilPart: part + 1, manzilParts: parts }
}

const versesIn = (l: Lesson) => l.to - l.from + 1

/**
 * Lessons done in a new plan (same start order, different lesson size) that keeps the same memorised verses:
 * the longest prefix of new lessons that fits inside what was already memorised.
 */
export function convertDone(oldAll: Lesson[], done: number, newAll: Lesson[]): number {
  const memorised = oldAll.slice(0, done).reduce((n, l) => n + versesIn(l), 0)
  let k = 0
  let n = 0
  while (k < newAll.length && n + versesIn(newAll[k]) <= memorised) n += versesIn(newAll[k++])
  return k
}

/** Calendar estimate for the remaining lessons at `perWeek` study days a week. */
export function estimate(all: Lesson[], done: number, perWeek: number) {
  const remaining = Math.max(0, all.length - done)
  const weeks = remaining / Math.max(1, perWeek)
  return { remaining, weeks, years: weeks / 52.18 }
}

// ---------- Practice ----------

export interface Pattern {
  id: string
  /** Read while looking. */
  look: number
  /** Recite from memory. */
  recall: number
  /** Recite from the first verse up to this one, joining them. */
  link: number
}

export const PATTERNS: Pattern[] = [
  { id: '10-5-3', look: 10, recall: 5, link: 3 },
  { id: '20-20', look: 20, recall: 20, link: 5 },
  { id: '5-3-1', look: 5, recall: 3, link: 1 },
]

export type Phase = 'look' | 'recall' | 'link'
export interface Step {
  verse: number
  phase: Phase
  target: number
}

/** The ordered steps for a passage: each verse look → recall, then link from the first verse (skipped for the first). */
export function practiceSteps(from: number, to: number, p: Pattern): Step[] {
  const out: Step[] = []
  for (let v = from; v <= to; v++) {
    out.push({ verse: v, phase: 'look', target: p.look }, { verse: v, phase: 'recall', target: p.recall })
    if (v > from) out.push({ verse: v, phase: 'link', target: p.link })
  }
  return out
}

const MARKS = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g
/** First-letter hint for a word: its first written letter followed by a tail. */
export function hint(token: string): string {
  const bare = token.replace(MARKS, '')
  const first = [...bare][0] ?? ''
  return bare.length > 1 ? `${first}ـ…` : first
}
