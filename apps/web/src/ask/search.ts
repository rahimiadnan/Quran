import type { Corpus } from '../engine'
import { normalize } from '../engine/text'

export interface DictEntry {
  lemma: string
  root: string | null
  category: string
  ms: string[]
  en: string[]
  note?: { ms: string; en: string }
}

export interface LemmaInfo {
  lemma: string
  root: string | null
  /** All words with this lemma (no recipe filters). */
  count: number
}

export interface Hit extends LemmaInfo {
  entry?: DictEntry
  score: number
}

export type LemmaIndex = Map<string, LemmaInfo>

/** Lemma comparison keeps vowels (مَلَك angel vs مَلِك king), as in the recipe engine. */
export const lemmaKey = (s: string) => s.normalize('NFD')

const indexCache = new WeakMap<Corpus, LemmaIndex>()

export function lemmaIndex(corpus: Corpus): LemmaIndex {
  let idx = indexCache.get(corpus)
  if (!idx) {
    idx = new Map()
    for (const w of corpus.words) {
      if (!w.lemma) continue
      const k = lemmaKey(w.lemma)
      const info = idx.get(k)
      if (info) info.count++
      else idx.set(k, { lemma: w.lemma, root: w.root, count: 1 })
    }
    indexCache.set(corpus, idx)
  }
  return idx
}

/** Case-, accent- and punctuation-insensitive form of a Malay/English query or keyword. */
export function foldLatin(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[-'’()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export const isArabic = (s: string) => /[\u0600-\u06FF]/.test(s)

function keywordScore(keyword: string, q: string): number {
  const k = foldLatin(keyword)
  if (k === q) return 3
  if (k.startsWith(q) || k.split(' ').some((w) => w.startsWith(q))) return 2
  return q.length >= 3 && k.includes(q) ? 1 : 0
}

const MAX_HITS = 40

/**
 * Malay/English queries match dictionary keywords (both languages, whatever the UI language).
 * Arabic queries match any lemma in the corpus by its letters (marks ignored) or by its root.
 */
export function search(dict: DictEntry[], index: LemmaIndex, query: string): Hit[] {
  const byLemma = new Map(dict.map((e) => [lemmaKey(e.lemma), e]))
  if (isArabic(query)) {
    const q = normalize(query).replace(/\s+/g, '')
    if (!q) return []
    const hits: Hit[] = []
    for (const info of index.values()) {
      const score = normalize(info.lemma) === q ? 2 : info.root === q ? 1 : 0
      if (score) hits.push({ ...info, entry: byLemma.get(lemmaKey(info.lemma)), score })
    }
    return hits.sort((a, b) => b.score - a.score || b.count - a.count).slice(0, MAX_HITS)
  }
  const q = foldLatin(query)
  if (q.length < 2) return []
  const hits: Hit[] = []
  for (const entry of dict) {
    const score = Math.max(0, ...[...entry.ms, ...entry.en].map((k) => keywordScore(k, q)))
    const info = index.get(lemmaKey(entry.lemma))
    if (score && info) hits.push({ ...info, entry, score })
  }
  return hits.sort((a, b) => b.score - a.score || b.count - a.count).slice(0, MAX_HITS)
}

export function lemmasOfRoot(index: LemmaIndex, root: string): LemmaInfo[] {
  return [...index.values()].filter((i) => i.root === root).sort((a, b) => b.count - a.count)
}

export type AskUnit = 'lemma' | 'root'

/** Validates the lemma and unit from a permalink: unknown lemmas are dropped; root needs a lemma that has one. */
export function resolveSelection(index: LemmaIndex, l: string | null, u: string | null): { info: LemmaInfo; unit: AskUnit } | null {
  const info = l ? index.get(lemmaKey(l)) : undefined
  if (!info) return null
  return { info, unit: u === 'root' && info.root ? 'root' : 'lemma' }
}
