// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { loadCorpus } from '../engine/testData'
import { BACKUP_KEYS, BackupError, createBackup, parseBackup, restoreBackup } from './backup'
import { ayahTokens } from './format'
import { decodeOverrides, encodeOverrides } from './permalink'
import { parseHash } from './router'

function memoryStore(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init))
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    snapshot: () => Object.fromEntries(m),
  }
}

describe('progress backup', () => {
  it('round-trips progress and replaces what was on the new device', () => {
    const from = memoryStore({ lang: 'en', 'kosa.cards': '{"a":{"box":2}}', 'hafazan.mode': '"hint"', unrelated: 'x' })
    const file = JSON.stringify(createBackup(from))
    const to = memoryStore({ 'kosa.daily': '{"day":1,"introduced":3}', lang: 'ms', other: 'keep' })
    restoreBackup(to, parseBackup(file))
    expect(to.snapshot()).toEqual({ lang: 'en', 'kosa.cards': '{"a":{"box":2}}', 'hafazan.mode': '"hint"', other: 'keep' })
  })

  it('rejects files that are not a valid backup and ignores unknown keys', () => {
    const valid = createBackup(memoryStore())
    for (const bad of ['nope', '[]', '{}', JSON.stringify({ ...valid, app: 'other' }), JSON.stringify({ ...valid, data: { 'kosa.cards': 5 } }), JSON.stringify({ ...valid, data: { 'kosa.cards': '{broken' } })]) {
      expect(() => parseBackup(bad), bad).toThrow(BackupError)
    }
    expect(parseBackup(JSON.stringify({ ...valid, data: { evil: 'x', lang: 'ar' } })).data).toEqual({ lang: 'ar' })
  })

  it('covers every key the pages store with useStored', () => {
    const dir = fileURLToPath(new URL('../pages/', import.meta.url))
    const used = readdirSync(dir)
      .filter((f) => f.endsWith('.tsx'))
      .flatMap((f) => [...readFileSync(dir + f, 'utf8').matchAll(/useStored(?:<[^(]*>)?\('([^']+)'/g)].map((m) => m[1]))
    expect(used.length).toBeGreaterThan(0)
    for (const key of used) expect(BACKUP_KEYS, key).toContain(key)
  })
})

describe('permalink', () => {
  it('round-trips recipe overrides', () => {
    const o = { number: ['S' as const], allowPrefixes: ['DET'], allowSuffixPronouns: false, includeCompounds: true, includeBasmala11: false }
    expect(decodeOverrides(encodeOverrides(o))).toEqual(o)
  })

  it('drops malformed or unknown input', () => {
    expect(decodeOverrides(null)).toEqual({})
    expect(decodeOverrides('not base64 json')).toEqual({})
    expect(decodeOverrides(encodeOverrides({ number: ['X'], target: 'evil', includeCompounds: 'yes' } as never))).toEqual({})
  })
})

describe('router', () => {
  it('parses path and query from the hash', () => {
    const r = parseHash('#/claim/art-yawm-365?r=abc')
    expect(r.path).toEqual(['claim', 'art-yawm-365'])
    expect(r.query.get('r')).toBe('abc')
    expect(parseHash('').path).toEqual([])
  })
})

describe('ayah token mapping', () => {
  const corpus = loadCorpus()
  const tokensFor = (s: number, a: number) => ayahTokens(corpus, corpus.ayahs.find((x) => x.surah === s && x.ayah === a)!)

  it('skips the unnumbered Basmala prefix', () => {
    const { prefix, map } = tokensFor(2, 1)
    expect(prefix).toBe(4)
    expect(map.get(1)).toEqual([4])
  })

  it('maps one QAC word onto two Tanzil tokens (بعد ما, 2:181)', () => {
    const { tokens, map } = tokensFor(2, 181)
    const covered = map.get(3)!
    expect(covered).toHaveLength(2)
    expect(map.get(4)).toEqual([covered[1] + 1])
    expect(map.get(13)).toEqual([tokens.length - 1])
  })

  it('maps إل ياسين (37:130) onto two tokens', () => {
    expect(tokensFor(37, 130).map.get(3)).toEqual([2, 3])
  })
})
