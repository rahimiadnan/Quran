// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { loadCorpus } from '../engine/testData'
import { ayahTokens } from './format'
import { decodeOverrides, encodeOverrides } from './permalink'
import { parseHash } from './router'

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
