// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { loadCorpus } from '../engine/testData'
import { allRoots, bridges, coMentions, findRoot, lemmaTable, nameNodes, NAMES, overview, poissonTail, PRESET_ROOTS, REVELATION_ORDER, rootTree } from './analysis'

const corpus = loadCorpus()

describe('overview', () => {
  it('matches the corpus totals', () => {
    const o = overview(corpus)
    expect([o.surahs, o.ayahs, o.words, o.lemmas, o.roots, o.hapax, o.allah, o.makki, o.madani]).toEqual([114, 6236, 77429, 4763, 1651, 1958, 2699, 86, 28])
    // Text on the skyline: Madani verses are longer.
    expect(o.wordsPerVerse.madani).toBeGreaterThan(o.wordsPerVerse.makki * 1.5)
  })

  it('has a revelation order that is a permutation and agrees with the Makki/Madani labels', () => {
    expect([...REVELATION_ORDER].sort((a, b) => a - b)).toEqual(corpus.surahs.map((s) => s.id))
    expect([REVELATION_ORDER[0], REVELATION_ORDER[113]]).toEqual([96, 110])
    const type = (id: number) => corpus.surahs[id - 1].type
    expect(REVELATION_ORDER.slice(0, 86).every((id) => type(id) === 'meccan')).toBe(true)
    expect(REVELATION_ORDER.slice(86).every((id) => type(id) === 'medinan')).toBe(true)
  })
})

describe('dictionary and roots', () => {
  it('ranks lemmas by count with per-surah spreads that add up', () => {
    const t = lemmaTable(corpus)
    expect(t.reduce((n, r) => n + r.count, 0)).toBe(corpus.words.filter((w) => w.lemma).length)
    for (const r of t.slice(0, 50)) expect(r.perSurah.reduce((a, b) => a + b, 0)).toBe(r.count)
    const top = t.filter((r) => r.root)[0]
    expect([top.lemma.normalize('NFD'), top.count]).toEqual(['اللَّه'.normalize('NFD'), 2699])
  })

  it('builds the root tree of علم and finds every preset root', () => {
    const tree = rootTree(corpus, 'علم')
    expect(tree.count).toBe(854)
    expect(tree.branches[0].lemma.normalize('NFD')).toBe('عَلِمَ'.normalize('NFD'))
    expect(tree.branches[0].count).toBe(382)
    for (const r of PRESET_ROOTS) expect(allRoots(corpus).has(r), r).toBe(true)
    expect(findRoot(corpus, 'ا م ن')).toBe('أمن')
    expect(findRoot(corpus, 'xyz')).toBeNull()
  })
})

describe('star map', () => {
  const nodes = nameNodes(corpus)
  const byId = (id: string) => nodes.findIndex((n) => n.entity.id === id)

  it('finds every name, with Salih and Dhul-Kifl limited to their verses', () => {
    for (const n of nodes) expect(n.count, n.entity.id).toBeGreaterThan(0)
    expect(nodes[byId('salih')].count).toBe(9)
    expect(nodes[byId('dhulkifl')].count).toBe(2)
    expect(nodes[byId('muhammad')].count).toBe(5)
    expect(new Set(NAMES.map((n) => n.id)).size).toBe(NAMES.length)
  })

  it('computes the Poisson tail', () => {
    expect(poissonTail(0, 3)).toBe(1)
    expect(poissonTail(1, 2)).toBeCloseTo(1 - Math.exp(-2))
  })

  it('keeps the prophet and Allah texts true', () => {
    const prophets = nodes.map((n, i) => (n.entity.kind === 'prophet' ? i : -1)).filter((i) => i >= 0)
    const links = coMentions(corpus, prophets)
    const pair = (a: string, b: string) => links.find((l) => (l.a === byId(a) && l.b === byId(b)) || (l.a === byId(b) && l.b === byId(a)))!
    expect(pair('ishaq', 'yaqub')).toMatchObject({ observed: 13, notable: true })
    expect(pair('musa', 'harun')).toMatchObject({ observed: 12, notable: true })
    const all = coMentions(corpus, nodes.map((_, i) => i))
    const withAllah = (id: string) => all.find((l) => l.a === byId('allah') && l.b === byId(id))!
    expect(withAllah('musa').observed).toBeLessThan(withAllah('musa').expected)
    expect(withAllah('isa').observed).toBeGreaterThan(2 * withAllah('isa').expected)
  })

  it('bridges: neighbours share more than chance, more so in revelation order', () => {
    const b = bridges(corpus)
    expect(b.total).toBe(720)
    expect(b.list.reduce((n, x) => n + x.lemmas.length, 0)).toBe(720)
    const mushaf = b.closeness(1, 'mushaf')
    const rev = b.closeness(1, 'revelation')
    expect(mushaf.observed / mushaf.expected).toBeGreaterThan(1.2)
    expect(rev.observed / rev.expected).toBeGreaterThan(mushaf.observed / mushaf.expected)
    // Expected counts over all pairs add up to the number of bridges (approximately; self-pairs are excluded).
    let e = 0
    for (let a = 1; a <= 114; a++) for (let c = a + 1; c <= 114; c++) e += (b.degree[a] * b.degree[c]) / (2 * b.total - 1)
    expect(e).toBeGreaterThan(0.9 * b.total)
    expect(e).toBeLessThanOrEqual(b.total)
  })
})
