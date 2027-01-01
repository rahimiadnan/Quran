// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { loadCorpus } from '../engine/testData'
import { lemmaTable } from '../cerap/analysis'
import { coverage, INTERVALS, queue, review, VOCAB, wordStats, type Cards } from '../kosa/deck'
import { parseVerseRange } from '../lib/verses'
import { DUAS, MOODS, verseOfDay } from '../rasa/moods'
import { convertDone, estimate, hint, juzOf, lessonRef, lessons, pageOf, practiceSteps, PATTERNS, session, surahOrder, verses } from './plan'

const corpus = loadCorpus()

describe('hafazan plan', () => {
  it('maps verses to pages and juz of the Madani mushaf', () => {
    expect([pageOf(1, 1), pageOf(2, 142), pageOf(78, 1), pageOf(114, 6)]).toEqual([1, 22, 582, 604])
    expect([juzOf(1, 1), juzOf(2, 141), juzOf(2, 142), juzOf(67, 1), juzOf(114, 6)]).toEqual([1, 1, 2, 29, 30])
  })

  it('estimates lines from the text lines of each page', () => {
    const total = verses(corpus).reduce((n, v) => n + v.lines, 0)
    expect(total).toBeCloseTo(8820, 0)
  })

  it('covers every verse once, starting from An-Nas for the Juz 30 order, without crossing surahs', () => {
    expect(surahOrder('juz30').slice(0, 2)).toEqual([114, 113])
    expect(new Set(surahOrder('juz30')).size).toBe(114)
    for (const order of ['juz30', 'mushaf'] as const) {
      const all = lessons(corpus, order, 5)
      expect(all.reduce((n, l) => n + l.to - l.from + 1, 0)).toBe(6236)
      for (const l of all) expect(l.to).toBeGreaterThanOrEqual(l.from)
    }
    expect(lessonRef(lessons(corpus, 'juz30', 5)[0])).toBe('114:1-6')
    expect(lessonRef(lessons(corpus, 'mushaf', 5)[0])).toBe('1:1-7')
  })

  it('builds the daily triple dose and rotates long revision through every older lesson', () => {
    const all = lessons(corpus, 'mushaf', 5)
    const start = session(all, { done: 0, days: 0, last: null })
    expect([start.sabaq, start.sabqi.length, start.manzil.length]).toEqual([all[0], 0, 0])
    const later = { done: 30, days: 0, last: null }
    const s = session(all, later, 7, 7)
    expect(s.sabaq).toBe(all[30])
    expect(s.sabqi).toEqual(all.slice(23, 30))
    const seen = new Set<string>()
    for (let d = 0; d < s.manzilParts; d++) {
      const part = session(all, { ...later, days: d }, 7, 7).manzil
      expect(part.length, `part ${d + 1}`).toBeGreaterThan(0)
      for (const l of part) seen.add(lessonRef(l))
    }
    expect(seen.size).toBe(23)
    // Small backlogs (8 older lessons over 7 days) still give every day something to revise.
    for (let d = 0; d < 7; d++) expect(session(all, { done: 15, days: d, last: null }, 7, 7).manzil.length).toBeGreaterThan(0)
    expect(estimate(all, 30, 5).remaining).toBe(all.length - 30)
  })

  it('keeps the memorised verses when the lesson size changes', () => {
    const five = lessons(corpus, 'juz30', 5)
    const ten = lessons(corpus, 'juz30', 10)
    const memorised = five.slice(0, 20).reduce((n, l) => n + l.to - l.from + 1, 0)
    const k = convertDone(five, 20, ten)
    const kept = ten.slice(0, k).reduce((n, l) => n + l.to - l.from + 1, 0)
    expect(kept).toBeLessThanOrEqual(memorised)
    expect(kept + (ten[k].to - ten[k].from + 1)).toBeGreaterThan(memorised)
    expect(convertDone(five, 0, ten)).toBe(0)
  })

  it('orders practice steps look → recall → link, and hints the first letter', () => {
    const steps = practiceSteps(1, 3, PATTERNS[0])
    expect(steps.map((s) => `${s.verse}${s.phase}`)).toEqual(['1look', '1recall', '2look', '2recall', '2link', '3look', '3recall', '3link'])
    expect(hint('قُلْ')).toBe('قـ…')
  })
})

describe('vocabulary 500', () => {
  it('matches the live top-500 ranking of the corpus', () => {
    expect(VOCAB).toHaveLength(500)
    expect(VOCAB.map((w) => w.lemma)).toEqual(lemmaTable(corpus).slice(0, 500).map((r) => r.lemma))
    for (const w of VOCAB) expect(w.ms && w.en, w.lemma).toBeTruthy()
  })

  it('schedules cards with Leitner boxes and queues due cards before new ones', () => {
    const today = 100
    expect(review(undefined, true, today)).toEqual({ box: 1, due: today + INTERVALS[1] })
    expect(review({ box: 4, due: 0 }, true, today)).toEqual({ box: 5, due: today + 16 })
    expect(review({ box: 4, due: 0 }, false, today)).toEqual({ box: 1, due: today })
    const cards: Cards = { [VOCAB[9].lemma]: { box: 2, due: 99 }, [VOCAB[1].lemma]: { box: 3, due: 200 } }
    const q = queue(cards, today, 3)
    expect(q[0]).toBe(VOCAB[9].lemma)
    expect(q).toEqual([VOCAB[9].lemma, VOCAB[0].lemma, VOCAB[2].lemma, VOCAB[3].lemma])
  })

  it('gives every word an example verse that contains it, and computes coverage', () => {
    const stats = wordStats(corpus)
    for (const w of VOCAB.slice(0, 50)) {
      const s = stats.get(w.lemma)!
      const hit = corpus.words.find((x) => x.surah === s.example.surah && x.ayah === s.example.ayah && x.word === s.example.word)
      expect(hit?.lemma, w.lemma).toBe(w.lemma)
    }
    const all = Object.fromEntries(VOCAB.map((w) => [w.lemma, { box: 3, due: 0 }]))
    const c = coverage(all, stats, corpus.words.length)
    expect(c.known).toBe(500)
    expect(c.share).toBeGreaterThan(0.77)
  })
})

describe('verses for how you feel', () => {
  const valid = (ref: string) => {
    const r = parseVerseRange(ref)
    return !!r && r.to >= r.from && r.to <= (corpus.surahs[r.surah - 1]?.ayahCount ?? 0)
  }
  it('points every mood verse and dua at real verses', () => {
    expect(new Set(MOODS.map((m) => m.id)).size).toBe(MOODS.length)
    for (const m of MOODS) {
      expect(m.refs.length, m.id).toBeGreaterThanOrEqual(5)
      for (const r of m.refs) expect(valid(r), `${m.id} ${r}`).toBe(true)
    }
    for (const d of DUAS) expect(valid(d.ref), d.ref).toBe(true)
  })
  it('picks the same verse all day and cycles through the list', () => {
    const m = MOODS[0]
    expect(verseOfDay(m, 20000)).toBe(verseOfDay(m, 20000))
    const week = new Set(Array.from({ length: m.refs.length }, (_, d) => verseOfDay(m, 20000 + d)))
    expect(week.size).toBe(m.refs.length)
  })
})
