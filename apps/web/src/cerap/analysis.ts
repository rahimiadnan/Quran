// Balai Cerap (Observatory): overview numbers, lemma frequencies, root trees,
// co-mention networks and surah "bridges", each pattern next to what chance would give.
import namesFile from '../../../../data/curated/names.json'
import orderFile from '../../../../data/curated/revelation_order.json'
import { corpusTotal } from '../engine/checks'
import { normalize } from '../engine/text'
import type { Corpus, Localized } from '../engine/types'

function memo<T>(fn: (c: Corpus) => T): (c: Corpus) => T {
  const m = new WeakMap<Corpus, T>()
  return (c) => {
    if (!m.has(c)) m.set(c, fn(c))
    return m.get(c)!
  }
}

const nfd = (s: string) => s.normalize('NFD')
const ALLAH = nfd('اللَّه')

/** REVELATION_ORDER[k] = surah revealed (k+1)-th. */
export const REVELATION_ORDER: number[] = (orderFile as { order: number[] }).order
/** REVELATION_RANK[surah] = 1-based position in the revelation order. */
export const REVELATION_RANK: number[] = (() => {
  const r = new Array<number>(115).fill(0)
  REVELATION_ORDER.forEach((s, i) => (r[s] = i + 1))
  return r
})()

// ---------- Overview ----------

export const overview = memo((corpus: Corpus) => {
  const words = new Array<number>(115).fill(0)
  const lemmas = new Map<string, number>()
  const roots = new Set<string>()
  for (const w of corpus.words) {
    words[w.surah]++
    if (w.lemma) {
      const k = nfd(w.lemma)
      lemmas.set(k, (lemmas.get(k) ?? 0) + 1)
    }
    if (w.root) roots.add(w.root)
  }
  const makki = corpus.surahs.filter((s) => s.type === 'meccan')
  const madani = corpus.surahs.filter((s) => s.type !== 'meccan')
  const perVerse = (ss: typeof makki) => ss.reduce((n, s) => n + words[s.id], 0) / ss.reduce((n, s) => n + s.ayahCount, 0)
  return {
    surahs: corpus.surahs.length,
    ayahs: corpus.ayahs.length,
    words: corpus.words.length,
    letters: corpusTotal(corpus, 'skeleton_letters_tanzil'),
    lemmas: lemmas.size,
    roots: roots.size,
    hapax: [...lemmas.values()].filter((n) => n === 1).length,
    allah: lemmas.get(ALLAH) ?? 0,
    makki: makki.length,
    madani: madani.length,
    /** Words per surah, index = surah number. */
    wordsPerSurah: words,
    wordsPerVerse: { makki: perVerse(makki), madani: perVerse(madani) },
  }
})

// ---------- Lemma table (Mu'jam) ----------

export interface LemmaRow {
  lemma: string
  root: string | null
  pos: string
  count: number
  /** Occurrences per surah, index = surah − 1. */
  perSurah: Uint16Array
  surahs: number
  /** First occurrence "s:a:w" and its written form. */
  first: string
  form: string
}

export const lemmaTable = memo((corpus: Corpus): LemmaRow[] => {
  const rows = new Map<string, LemmaRow>()
  for (const w of corpus.words) {
    if (!w.lemma) continue
    let r = rows.get(w.lemma)
    if (!r) {
      r = { lemma: w.lemma, root: w.root, pos: w.pos, count: 0, perSurah: new Uint16Array(114), surahs: 0, first: `${w.surah}:${w.ayah}:${w.word}`, form: w.form }
      rows.set(w.lemma, r)
    }
    r.count++
    if (r.perSurah[w.surah - 1]++ === 0) r.surahs++
  }
  // Corpus order is mushaf order, so ties keep the earlier first occurrence first.
  return [...rows.values()].sort((a, b) => b.count - a.count)
})

// ---------- Root forest ----------

export interface RootBranch {
  lemma: string
  count: number
  form: string
  pos: string
}

export function rootTree(corpus: Corpus, root: string) {
  const branches: RootBranch[] = lemmaTable(corpus)
    .filter((r) => r.root === root)
    .map((r) => ({ lemma: r.lemma, count: r.count, form: r.form, pos: r.pos }))
  const surahs = new Set<number>()
  for (const w of corpus.words) if (w.root === root) surahs.add(w.surah)
  return { root, branches, count: branches.reduce((n, b) => n + b.count, 0), surahs: surahs.size }
}

export const allRoots = memo((corpus: Corpus) => {
  const m = new Map<string, number>()
  for (const w of corpus.words) if (w.root) m.set(w.root, (m.get(w.root) ?? 0) + 1)
  return m
})

export const PRESET_ROOTS = ['علم', 'قول', 'أمن', 'كتب', 'عبد', 'رحم', 'هدي', 'سلم', 'صبر']

/** Finds a corpus root from typed letters (marks and spaces ignored; plain alif may stand for hamza). */
export function findRoot(corpus: Corpus, text: string): string | null {
  const roots = allRoots(corpus)
  const q = normalize(text).replace(/[\s،,]+/g, '')
  if (!q) return null
  if (roots.has(q)) return q
  const variants = [q.replace(/ا/g, 'أ'), q.replace(/ا/g, 'ء'), q.replace(/ى/g, 'ي')]
  return variants.find((v) => roots.has(v)) ?? null
}

export const STAR_TABS = ['prophets', 'names', 'bridges', 'chrono'] as const
export type StarTab = (typeof STAR_TABS)[number]

// ---------- Named figures and co-mentions ----------

export type NameKind = 'allah' | 'prophet' | 'other'
export interface NameEntity {
  id: string
  kind: NameKind
  lemmas: string[]
  refs?: string[]
  label: Localized
}
export const NAMES = (namesFile as unknown as { names: NameEntity[] }).names

export interface NameNode {
  entity: NameEntity
  /** Matching words. */
  count: number
  /** Global verse indices (0-based) where the name occurs. */
  verses: Set<number>
  surahs: Set<number>
}

export const nameNodes = memo((corpus: Corpus): NameNode[] => {
  const verseIndex = new Map(corpus.ayahs.map((a, i) => [`${a.surah}:${a.ayah}`, i]))
  return NAMES.map((entity) => {
    // Typed lemmas may order shadda and vowels differently from QAC; NFD makes them comparable.
    const lemmas = new Set(entity.lemmas.map(nfd))
    const refs = entity.refs ? new Set(entity.refs) : null
    const node: NameNode = { entity, count: 0, verses: new Set(), surahs: new Set() }
    for (const w of corpus.words) {
      if (!w.lemma || !lemmas.has(nfd(w.lemma))) continue
      const ref = `${w.surah}:${w.ayah}`
      if (refs && !refs.has(ref)) continue
      node.count++
      node.verses.add(verseIndex.get(ref)!)
      node.surahs.add(w.surah)
    }
    return node
  })
})

/** P(X ≥ k) for X ~ Poisson(λ). */
export function poissonTail(k: number, lambda: number): number {
  if (k <= 0) return 1
  let term = Math.exp(-lambda)
  let below = term
  for (let i = 1; i < k; i++) {
    term *= lambda / i
    below += term
  }
  return Math.max(0, 1 - below)
}

export interface CoLink {
  a: number
  b: number
  /** Verses that name both. */
  observed: number
  /** If the two names were placed in verses independently: va × vb / verses. */
  expected: number
  p: number
  /** Still unusual after allowing for every pair tested (Bonferroni, 5%). */
  notable: boolean
}

/** Verse co-mentions among the given nodes (indices into nameNodes). */
export function coMentions(corpus: Corpus, nodes: number[]): CoLink[] {
  const all = nameNodes(corpus)
  const n = corpus.ayahs.length
  const links: CoLink[] = []
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const A = all[nodes[i]]
      const B = all[nodes[j]]
      let observed = 0
      for (const v of A.verses) if (B.verses.has(v)) observed++
      const expected = (A.verses.size * B.verses.size) / n
      links.push({ a: nodes[i], b: nodes[j], observed, expected, p: observed ? poissonTail(observed, expected) : 1, notable: false })
    }
  }
  const tests = links.length
  for (const l of links) l.notable = l.observed > 0 && l.p * tests < 0.05
  return links
}

// ---------- Bridges between surahs ----------

export interface Bridge {
  a: number
  b: number
  /** Lemmas found in these two surahs and nowhere else. */
  lemmas: string[]
  /** Expected count if bridge lemmas joined surahs at random, given each surah's number of bridge lemmas. */
  expected: number
}

export const bridges = memo((corpus: Corpus) => {
  const pairs = new Map<string, Bridge>()
  const degree = new Array<number>(115).fill(0)
  let total = 0
  for (const r of lemmaTable(corpus)) {
    if (r.surahs !== 2) continue
    const ends: number[] = []
    r.perSurah.forEach((n, i) => n > 0 && ends.push(i + 1))
    const [a, b] = ends
    const k = `${a}-${b}`
    let br = pairs.get(k)
    if (!br) pairs.set(k, (br = { a, b, lemmas: [], expected: 0 }))
    br.lemmas.push(r.lemma)
    degree[a]++
    degree[b]++
    total++
  }
  // Configuration model: each lemma has two ends, and ends pair up at random.
  const ends = 2 * total
  const expectedOf = (a: number, b: number) => (degree[a] * degree[b]) / (ends - 1)
  for (const br of pairs.values()) br.expected = expectedOf(br.a, br.b)
  const list = [...pairs.values()].sort((x, y) => y.lemmas.length - x.lemmas.length || x.a - y.a || x.b - y.b)

  /** Bridge lemmas whose two surahs are within `d` places (mushaf or revelation order), vs expected. */
  const closeness = (d: number, order: 'mushaf' | 'revelation') => {
    const pos = (s: number) => (order === 'mushaf' ? s : REVELATION_RANK[s])
    let observed = 0
    let expected = 0
    for (const br of list) if (Math.abs(pos(br.a) - pos(br.b)) <= d) observed += br.lemmas.length
    for (let a = 1; a <= 114; a++) for (let b = a + 1; b <= 114; b++) if (Math.abs(pos(a) - pos(b)) <= d) expected += expectedOf(a, b)
    return { observed, expected, total }
  }
  return { list, total, degree, closeness }
})
