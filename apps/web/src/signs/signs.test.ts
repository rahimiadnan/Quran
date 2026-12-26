// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { loadClaims, loadCorpus } from '../engine/testData'
import { keyWords, parseRange, rootStats, signAyahs, SIGN_FIELDS, SIGN_LABELS, SIGNS } from './signs'

const corpus = loadCorpus()

describe('signs', () => {
  it('has 45 unique signs with known fields, labels and both languages', () => {
    expect(SIGNS).toHaveLength(45)
    expect(new Set(SIGNS.map((s) => s.id)).size).toBe(SIGNS.length)
    for (const s of SIGNS) {
      expect(SIGN_FIELDS, s.id).toContain(s.field)
      expect(SIGN_LABELS, s.id).toContain(s.label)
      for (const text of [s.title, s.claim, s.reading]) expect(text.ms && text.en, s.id).toBeTruthy()
      expect(s.source.url, s.id).toMatch(/^https:\/\//)
    }
  })

  it('points every sign at real verses that contain its key root', () => {
    for (const s of SIGNS) {
      const { from, to } = parseRange(s.ref)
      expect(signAyahs(corpus, s), s.id).toHaveLength(to - from + 1)
      expect(keyWords(corpus, s).length, `${s.id} ${s.root}`).toBeGreaterThan(0)
    }
  })

  it('computes root statistics from the corpus', () => {
    const tariq = SIGNS.find((s) => s.id === 'tariq')!
    const stats = rootStats(corpus, tariq.root)
    expect(stats.count).toBe(11)
    expect(stats.lemmas.some((l) => l.lemma === 'طارِق')).toBe(true)
  })

  it('links only to claims that exist', () => {
    const ids = new Set(loadClaims().map((c) => c.id))
    for (const s of SIGNS) if (s.claimId) expect(ids, s.id).toContain(s.claimId)
  })
})
