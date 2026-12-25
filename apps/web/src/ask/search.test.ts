// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { loadCorpus } from '../engine/testData'
import { foldLatin, lemmaIndex, lemmaKey, lemmasOfRoot, resolveSelection, search, type DictEntry } from './search'

const DICT: DictEntry[] = JSON.parse(
  readFileSync(fileURLToPath(new URL('../../../../data/curated/ask_dictionary.json', import.meta.url)), 'utf8'),
).entries

describe('ask dictionary', () => {
  const index = lemmaIndex(loadCorpus())

  it('every lemma occurs in the corpus, with the recorded root, and appears once', () => {
    for (const e of DICT) {
      const info = index.get(lemmaKey(e.lemma))
      expect(info, e.lemma).toBeDefined()
      expect(info!.root, e.lemma).toBe(e.root)
    }
    expect(new Set(DICT.map((e) => lemmaKey(e.lemma))).size).toBe(DICT.length)
  })

  it('every entry has Malay and English keywords', () => {
    for (const e of DICT) {
      expect(e.ms.length, e.lemma).toBeGreaterThan(0)
      expect(e.en.length, e.lemma).toBeGreaterThan(0)
    }
  })
})

describe('ask search', () => {
  const index = lemmaIndex(loadCorpus())

  it('folds case, accents and hyphens', () => {
    expect(foldLatin('  Labah-Labah ')).toBe('labah labah')
    expect(foldLatin('Ramaḍān')).toBe('ramadan')
  })

  it('finds a Malay keyword, exact matches first', () => {
    const hits = search(DICT, index, 'Sabar')
    expect(hits[0].lemma).toBe('صَبْر')
    expect(hits.map((h) => h.lemma)).toContain('صَبَرَ')
  })

  it('a shared keyword lists every lemma it maps to', () => {
    const lemmas = search(DICT, index, 'takut').map((h) => h.lemma)
    expect(lemmas).toEqual(expect.arrayContaining(['خَشِيَ', 'خَوْف']))
  })

  it('finds English keywords whatever the UI language', () => {
    expect(search(DICT, index, 'patience')[0].lemma).toBe('صَبْر')
  })

  it('Arabic matches any corpus lemma by letters (marks ignored) or by root', () => {
    const byLetters = search(DICT, index, 'صبر')
    expect(byLetters[0].score).toBe(2)
    expect(byLetters.map((h) => h.lemma)).toEqual(expect.arrayContaining(['صَبْر', 'صَبَرَ']))
    // ملك: angel, king and dominion share letters; all are listed, most frequent first.
    const malak = search(DICT, index, 'مَلَك').map((h) => h.lemma)
    expect(malak).toEqual(expect.arrayContaining(['مَلَك', 'مَلِك']))
  })

  it('ignores queries too short to be meaningful', () => {
    expect(search(DICT, index, 'a')).toEqual([])
    expect(search(DICT, index, '  ')).toEqual([])
  })

  it('lists the lemmas of a root, most frequent first', () => {
    const fam = lemmasOfRoot(index, 'صبر')
    expect(fam.length).toBeGreaterThan(2)
    expect(fam[0].count).toBeGreaterThanOrEqual(fam[1].count)
  })

  it('validates permalink selections', () => {
    expect(resolveSelection(index, 'صَبْر', 'root')?.unit).toBe('root')
    expect(resolveSelection(index, 'صَبْر', 'bogus')?.unit).toBe('lemma')
    expect(resolveSelection(index, 'مُوسَى', 'root')?.unit).toBe('lemma') // proper noun: no root
    expect(resolveSelection(index, 'xyz', 'lemma')).toBeNull()
    expect(resolveSelection(index, null, null)).toBeNull()
  })
})
