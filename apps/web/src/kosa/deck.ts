// Kosa Kata 500: the most frequent Quranic lemmas as flashcards with a Leitner schedule.
import vocabFile from '../../../../data/curated/vocab500.json'
import type { Corpus } from '../engine/types'

export interface VocabWord {
  lemma: string
  en: string
  ms: string
}
export const VOCAB = (vocabFile as unknown as { words: VocabWord[] }).words

export interface CardState {
  /** 1 (new / forgotten) … 5 (well known). */
  box: number
  /** Local day number when the card is next due. */
  due: number
}
export type Cards = Record<string, CardState>

/** Days until the next review after a correct answer, by the box the card moves into. */
export const INTERVALS = [0, 1, 2, 4, 8, 16]
export const KNOWN_BOX = 3

export function review(state: CardState | undefined, known: boolean, today: number): CardState {
  if (!known) return { box: 1, due: today }
  const box = Math.min(5, (state?.box ?? 0) + 1)
  return { box, due: today + INTERVALS[box] }
}

/** Cards to study today: due reviews first (most overdue first), then up to `newLeft` unseen words by rank. */
export function queue(cards: Cards, today: number, newLeft: number): string[] {
  const due = VOCAB.filter((w) => cards[w.lemma] && cards[w.lemma].due <= today)
    .sort((a, b) => cards[a.lemma].due - cards[b.lemma].due)
    .map((w) => w.lemma)
  const fresh = VOCAB.filter((w) => !cards[w.lemma])
    .slice(0, Math.max(0, newLeft))
    .map((w) => w.lemma)
  return [...due, ...fresh]
}

export interface WordStats {
  count: number
  root: string | null
  /** A short verse that contains the word, for context. */
  example: { surah: number; ayah: number; word: number }
}

const statsCache = new WeakMap<Corpus, Map<string, WordStats>>()

/** Count, root and a short example verse for every vocabulary lemma. */
export function wordStats(corpus: Corpus): Map<string, WordStats> {
  const hit = statsCache.get(corpus)
  if (hit) return hit
  const wanted = new Set(VOCAB.map((w) => w.lemma))
  const verseLen = new Map<number, number>()
  for (const w of corpus.words) verseLen.set(w.surah * 1000 + w.ayah, (verseLen.get(w.surah * 1000 + w.ayah) ?? 0) + 1)
  const out = new Map<string, WordStats>()
  const bestLen = new Map<string, number>()
  for (const w of corpus.words) {
    if (!w.lemma || !wanted.has(w.lemma)) continue
    const len = verseLen.get(w.surah * 1000 + w.ayah)!
    const s = out.get(w.lemma)
    if (!s) {
      out.set(w.lemma, { count: 1, root: w.root, example: { surah: w.surah, ayah: w.ayah, word: w.word } })
      bestLen.set(w.lemma, len)
    } else {
      s.count++
      // Prefer a verse of 4–12 words: long enough for context, short enough to read at a glance.
      const score = (n: number) => (n < 4 ? 100 + n : Math.abs(n - 8))
      if (score(len) < score(bestLen.get(w.lemma)!)) {
        s.example = { surah: w.surah, ayah: w.ayah, word: w.word }
        bestLen.set(w.lemma, len)
      }
    }
  }
  statsCache.set(corpus, out)
  return out
}

/** Share of all words in the Quran covered by the lemmas the learner knows (box ≥ KNOWN_BOX). */
export function coverage(cards: Cards, stats: Map<string, WordStats>, totalWords: number) {
  let known = 0
  let words = 0
  for (const w of VOCAB) {
    if ((cards[w.lemma]?.box ?? 0) >= KNOWN_BOX) {
      known++
      words += stats.get(w.lemma)?.count ?? 0
    }
  }
  return { known, words, share: words / Math.max(1, totalWords) }
}
