import type { Corpus, Localized } from '../engine'
import { fetchData } from '../lib/data'
import type { AlignType, Pt } from './align'

export type L3 = Localized & { ar?: string }

export interface Band {
  observed: number
  mean: number
  low: number
  high: number
}

export interface MapWord {
  lemma: string
  label: L3
  count: number
  stats: Record<string, Record<AlignType, Band>>
  /** Per page (index = page − 1): [occurrences, occurrences with a partner]. */
  density: [number, number][]
}

export interface MapData {
  layout: 'B'
  pages: number
  needleDepth: number
  tolerances: number[]
  defaultTolerance: number
  trials: number
  types: AlignType[]
  presets: { pages: [number, number]; label: L3; twf: L3 }[]
  words: MapWord[]
}

export const loadMap = () => fetchData<MapData>('tawafuq_map')

interface LayoutFile {
  columns: string[]
  rows: (number | string)[][]
  other_lines: { columns: string[]; rows: [number, number, string][] }
}

export interface PageWord extends Pt {
  width: number
  ref: string
  part: number
  form: string
  lemma: string
}

export interface LayoutIndex {
  pages: number
  words: Map<number, PageWord[]>
  otherLines: Map<number, [number, string][]>
}

let layoutPromise: Promise<LayoutFile> | undefined
const loadLayoutFile = () => (layoutPromise ??= fetchData<LayoutFile>('layout_b'))

let indexCache: { corpus: Corpus; promise: Promise<LayoutIndex> } | undefined

/** Cached layout index for the given corpus (built once per corpus object). */
export function getLayoutIndex(corpus: Corpus): Promise<LayoutIndex> {
  if (indexCache?.corpus !== corpus) indexCache = { corpus, promise: loadLayoutIndex(corpus) }
  return indexCache.promise
}

/** Joins Layout B positions with QAC word forms and lemmas, grouped by page. */
export async function loadLayoutIndex(corpus: Corpus): Promise<LayoutIndex> {
  const file = await loadLayoutFile()
  const c = Object.fromEntries(file.columns.map((n, i) => [n, i]))
  const byRef = new Map(corpus.words.map((w) => [`${w.surah}:${w.ayah}:${w.word}`, w]))
  const words = new Map<number, PageWord[]>()
  for (const r of file.rows) {
    const ref = `${r[c.surah]}:${r[c.ayah]}:${r[c.word]}`
    const w = byRef.get(ref)
    const page = r[c.page] as number
    if (!words.has(page)) words.set(page, [])
    words.get(page)!.push({
      page,
      line: r[c.line] as number,
      x: r[c.x] as number,
      width: r[c.width] as number,
      ref,
      part: r[c.part] as number,
      form: w?.form ?? '',
      lemma: (w?.lemma ?? '').normalize('NFD'),
    })
  }
  const otherLines = new Map<number, [number, string][]>()
  for (const [page, line, type] of file.other_lines.rows) {
    if (!otherLines.has(page)) otherLines.set(page, [])
    otherLines.get(page)!.push([line, type])
  }
  return { pages: words.size, words, otherLines }
}

/** Occurrences of a lemma on the given pages (first glyph-word of each QAC word only). */
export function occurrences(index: LayoutIndex, lemma: string, pages: number[]): PageWord[] {
  const key = lemma.normalize('NFD')
  return pages.flatMap((p) => (index.words.get(p) ?? []).filter((w) => w.part === 1 && w.lemma === key))
}
