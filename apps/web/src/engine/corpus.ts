import type { Ayah, Corpus, GramNumber, Surah, Word } from './types'

interface Table {
  columns: string[]
  rows: unknown[][]
}

export interface BuildFiles {
  surah: Record<string, unknown>[]
  ayah: Table
  word: Table
  layout_b?: Table
  /** Page count of Layout B when the full layout table is not loaded (browser). */
  layoutPages?: number
}

function rows(t: Table): Record<string, unknown>[] {
  return t.rows.map((r) => Object.fromEntries(t.columns.map((c, i) => [c, r[i]])))
}

/** Builds the in-memory corpus from the JSON files in data/build. */
export function corpusFromBuild(files: BuildFiles): Corpus {
  const surahs: Surah[] = files.surah.map((s) => ({
    id: s.id as number,
    nameAr: s.name_ar as string,
    nameTranslit: s.name_translit as string,
    nameEn: s.name_en as string,
    type: s.type as string,
    ayahCount: s.ayah_count as number,
  }))
  const ayahs: Ayah[] = rows(files.ayah).map((a) => ({
    surah: a.surah as number,
    ayah: a.ayah as number,
    basmalaPrefixWords: a.basmala_prefix_words as number,
    text: a.text as string,
  }))
  const words: Word[] = rows(files.word).map((w, index) => ({
    index,
    surah: w.surah as number,
    ayah: w.ayah as number,
    word: w.word as number,
    form: w.form as string,
    pos: w.pos as string,
    lemma: w.lemma as string | null,
    root: w.root as string | null,
    number: w.number as GramNumber | null,
    gender: w.gender as 'M' | 'F' | null,
    prefixTags: w.prefix_tags as string[],
    stem: w.stem as string,
    suffixes: w.suffixes as string[],
    suffixTags: w.suffix_tags as string[],
  }))
  const pageCol = files.layout_b?.columns.indexOf('page') ?? -1
  const layoutPages = files.layout_b
    ? new Set(files.layout_b.rows.map((r) => r[pageCol])).size
    : (files.layoutPages ?? 0)
  return { surahs, ayahs, words, layoutPages }
}
