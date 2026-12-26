import signsFile from '../../../../data/curated/signs.json'
import type { Ayah, Corpus, Localized } from '../engine'

export type SignLabel = 'descriptive' | 'interpretive' | 'disputed'

export interface Sign {
  id: string
  field: string
  /** "s:a" or "s:a-b" */
  ref: string
  /** QAC root (unspaced) of the key word, highlighted in the passage. */
  root: string
  label: SignLabel
  title: Localized
  claim: Localized
  reading: Localized
  source: { name: string; url: string }
  /** Related claim on the Claims Wall. */
  claimId?: string
}

const file = signsFile as unknown as { fields: string[]; labels: SignLabel[]; signs: Sign[] }
export const SIGNS = file.signs
export const SIGN_FIELDS = file.fields
export const SIGN_LABELS = file.labels

export function parseRange(ref: string): { surah: number; from: number; to: number } {
  const [s, r] = ref.split(':')
  const [from, to = from] = r.split('-')
  return { surah: Number(s), from: Number(from), to: Number(to) }
}

export function signAyahs(corpus: Corpus, sign: Sign): Ayah[] {
  const { surah, from, to } = parseRange(sign.ref)
  return corpus.ayahs.filter((a) => a.surah === surah && a.ayah >= from && a.ayah <= to)
}

/** QAC words in the passage whose root is the sign's key root. */
export function keyWords(corpus: Corpus, sign: Sign) {
  const { surah, from, to } = parseRange(sign.ref)
  return corpus.words.filter((w) => w.surah === surah && w.ayah >= from && w.ayah <= to && w.root === sign.root)
}

type RootStats = { count: number; surahs: number; lemmas: { lemma: string; count: number }[] }
const rootCache = new WeakMap<Corpus, Map<string, RootStats>>()

/** Live statistics for a root across the whole Quran. */
export function rootStats(corpus: Corpus, root: string): RootStats {
  let m = rootCache.get(corpus)
  if (!m) rootCache.set(corpus, (m = new Map()))
  const hit = m.get(root)
  if (hit) return hit
  const lemmas = new Map<string, number>()
  const surahs = new Set<number>()
  let count = 0
  for (const w of corpus.words) {
    if (w.root !== root) continue
    count++
    surahs.add(w.surah)
    if (w.lemma) lemmas.set(w.lemma, (lemmas.get(w.lemma) ?? 0) + 1)
  }
  const out = { count, surahs: surahs.size, lemmas: [...lemmas].map(([lemma, n]) => ({ lemma, count: n })).sort((a, b) => b.count - a.count) }
  m.set(root, out)
  return out
}

export const quranComUrl = (ref: string) => `https://quran.com/${ref.replace(':', '/')}`
