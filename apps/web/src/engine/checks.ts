import { evaluate } from './arith'
import { parseRef, wordDistance } from './distance'
import { gravity, matchingSignificantDigits, planck } from './formulas'
import { runRecipe } from './recipe'
import { letterPosition, normalize, skeletonLetters } from './text'
import type { Check, CheckResult, Corpus, CorpusTotal, Word } from './types'

/** Checks that describe precision rather than whether the claimed value is reproduced. */
export const INFORMATIONAL: ReadonlySet<Check['type']> = new Set(['sig_figs'])

function isPrime(n: number): boolean {
  if (n < 2 || !Number.isInteger(n)) return false
  for (let p = 2; p * p <= n; p++) if (n % p === 0) return false
  return true
}

function lettersOf(words: Word[]): string[] {
  return words.flatMap((w) => skeletonLetters(w.form))
}

/** Letters of the Tanzil text of a surah, without the unnumbered Basmala prefix. */
function tanzilLetters(corpus: Corpus, surah: number): number {
  return corpus.ayahs
    .filter((a) => a.surah === surah)
    .reduce((n, a) => n + skeletonLetters(a.text.split(' ').slice(a.basmalaPrefixWords).join(' ')).length, 0)
}

const BASMALA_LETTERS = 19

export function surahLetters(
  corpus: Corpus,
  surah: number,
  opts: { text: 'tanzil' | 'qac'; includeBasmala: boolean; includeName: boolean },
): number {
  const body =
    opts.text === 'tanzil' ? tanzilLetters(corpus, surah) : lettersOf(corpus.words.filter((w) => w.surah === surah)).length
  // Surah 1 carries its Basmala as verse 1; surah 9 has none.
  const basmala = opts.includeBasmala && surah !== 1 && surah !== 9 ? BASMALA_LETTERS : 0
  const name = opts.includeName ? skeletonLetters(corpus.surahs[surah - 1].nameAr).length : 0
  return body + basmala + name
}

export function corpusTotal(corpus: Corpus, what: CorpusTotal): number {
  switch (what) {
    case 'surahs':
      return corpus.surahs.length
    case 'ayahs':
      return corpus.ayahs.length
    case 'qac_words':
      return corpus.words.length
    case 'tanzil_tokens':
      return corpus.ayahs.reduce((n, a) => n + a.text.split(' ').length, 0)
    case 'tanzil_tokens_without_basmala':
      return corpus.ayahs.reduce((n, a) => n + a.text.split(' ').length - a.basmalaPrefixWords, 0)
    case 'skeleton_letters_qac':
      return lettersOf(corpus.words).length
    case 'skeleton_letters_tanzil':
      return corpus.surahs.reduce((n, s) => n + tanzilLetters(corpus, s.id), 0)
    case 'unnumbered_basmalas':
      return corpus.ayahs.filter((a) => a.basmalaPrefixWords > 0).length
    case 'layout_pages':
      return corpus.layoutPages
    case 'surah_name_words':
      return corpus.surahs.reduce((n, s) => n + s.nameAr.split(' ').length, 0)
    case 'surah_name_letters':
      return corpus.surahs.reduce((n, s) => n + skeletonLetters(s.nameAr).length, 0)
  }
}

function basmalaOccurrences(corpus: Corpus): { refs: string[]; prefixed: number } {
  const basmala = corpus.words.filter((w) => w.surah === 1 && w.ayah === 1).map((w) => normalize(w.form))
  const refs: string[] = []
  const ws = corpus.words
  for (let i = 0; i + basmala.length <= ws.length; i++) {
    if (basmala.every((b, k) => normalize(ws[i + k].form) === b && ws[i + k].ayah === ws[i].ayah)) {
      refs.push(`${ws[i].surah}:${ws[i].ayah}`)
    }
  }
  return { refs, prefixed: corpusTotal(corpus, 'unnumbered_basmalas') }
}

function surahSymmetry(corpus: Corpus, surah: number) {
  const words = corpus.words.filter((w) => w.surah === surah)
  const side = Math.floor((words.length - 1) / 2)
  const first = words.slice(0, side)
  const last = words.slice(words.length - side)
  const letters = lettersOf(words)
  const mid = Math.floor(letters.length / 2)
  return {
    words: words.length,
    sideWords: side,
    middleWord: words.length % 2 ? words[side].form : null,
    lettersFirst: lettersOf(first).length,
    lettersLast: lettersOf(last).length,
    totalLetters: letters.length,
    middleLetter: letters.length % 2 ? letters[mid] : null,
    lettersBefore: mid,
    lettersAfter: letters.length - mid - 1,
  }
}

function near(value: number, expected: number, tolerance?: number): boolean {
  return Math.abs(value - expected) <= (tolerance ?? 1e-9 * Math.max(1, Math.abs(expected)))
}

export function runCheck(corpus: Corpus, check: Check): CheckResult {
  switch (check.type) {
    case 'count': {
      const r = runRecipe(corpus, check.recipe)
      return { type: check.type, pass: r.count === check.expected, value: r.count, expected: check.expected, occurrences: r.occurrences }
    }
    case 'corpus_total': {
      const v = corpusTotal(corpus, check.what)
      return { type: check.type, pass: v === check.expected, value: v, expected: check.expected, detail: { what: check.what } }
    }
    case 'global_ayah': {
      const a = corpus.ayahs[check.index - 1]
      const v = a ? `${a.surah}:${a.ayah}` : ''
      return { type: check.type, pass: v === check.expected, value: v, expected: check.expected, detail: { index: check.index } }
    }
    case 'sum_ayah_numbers': {
      const v = corpus.ayahs.reduce((n, a) => n + a.ayah, 0)
      return { type: check.type, pass: v === check.expected, value: v, expected: check.expected }
    }
    case 'is_prime':
      return { type: check.type, pass: isPrime(check.value), value: isPrime(check.value), expected: true, detail: { n: check.value } }
    case 'divisible': {
      const pass = check.value % check.by === 0
      return {
        type: check.type,
        pass,
        value: pass,
        expected: true,
        detail: { value: check.value, by: check.by, quotient: Math.floor(check.value / check.by), remainder: check.value % check.by },
      }
    }
    case 'expr': {
      const v = evaluate(check.expr)
      return { type: check.type, pass: near(v, check.expected, check.tolerance), value: v, expected: check.expected, detail: { expr: check.expr } }
    }
    case 'range_count': {
      const v = check.inclusive ? check.to - check.from + 1 : check.to - check.from
      return { type: check.type, pass: v === check.expected, value: v, expected: check.expected, detail: { from: check.from, to: check.to, inclusive: check.inclusive } }
    }
    case 'basmala_occurrences': {
      const { refs, prefixed } = basmalaOccurrences(corpus)
      const v = refs.length + prefixed
      return { type: check.type, pass: v === check.expected, value: v, expected: check.expected, detail: { inText: refs, unnumberedPrefixes: prefixed } }
    }
    case 'surah_symmetry': {
      const s = surahSymmetry(corpus, check.surah)
      const e = check.expected
      const pass =
        s.words === e.words &&
        s.sideWords === e.sideWords &&
        s.lettersFirst === e.sideLetters &&
        s.lettersLast === e.sideLetters &&
        s.middleLetter === e.middleLetter &&
        s.lettersBefore === e.lettersAroundMiddle &&
        s.lettersAfter === e.lettersAroundMiddle
      const value = `${s.sideWords}+1+${s.sideWords} / ${s.lettersFirst}|${s.lettersLast} / ${s.middleLetter} ${s.lettersBefore}|${s.lettersAfter}`
      const expected = `${e.sideWords}+1+${e.sideWords} / ${e.sideLetters}|${e.sideLetters} / ${e.middleLetter} ${e.lettersAroundMiddle}|${e.lettersAroundMiddle}`
      return { type: check.type, pass, value, expected, detail: s }
    }
    case 'letter_position': {
      const v = letterPosition(check.letter, check.order)
      return { type: check.type, pass: v === check.expected, value: v, expected: check.expected, detail: { letter: check.letter, order: check.order } }
    }
    case 'surah_letters': {
      const v = surahLetters(corpus, check.surah, check)
      return {
        type: check.type,
        pass: v === check.expected,
        value: v,
        expected: check.expected,
        detail: { surah: check.surah, text: check.text, includeBasmala: check.includeBasmala, includeName: check.includeName },
      }
    }
    case 'formula_g': {
      const v = gravity(corpus)
      return { type: check.type, pass: Math.abs(v / check.expected - 1) <= check.relTolerance, value: v, expected: check.expected }
    }
    case 'formula_h': {
      const v = planck(corpus)
      return { type: check.type, pass: Math.abs(v / check.expected - 1) <= check.relTolerance, value: v, expected: check.expected }
    }
    case 'ayah_stats': {
      const words = corpus.words.filter((w) => w.surah === check.surah && w.ayah === check.ayah).length
      const ayah = corpus.ayahs.find((a) => a.surah === check.surah && a.ayah === check.ayah)
      const letters = ayah ? skeletonLetters(ayah.text.split(' ').slice(ayah.basmalaPrefixWords).join(' ')).length : 0
      return {
        type: check.type,
        pass: words === check.expected.words && letters === check.expected.letters,
        value: `${words} / ${letters}`,
        expected: `${check.expected.words} / ${check.expected.letters}`,
        detail: { ref: `${check.surah}:${check.ayah}`, words, letters, text: ayah?.text },
      }
    }
    case 'sig_figs': {
      const v = matchingSignificantDigits(check.value, check.reference)
      return {
        type: check.type,
        pass: v >= check.claimedDigits,
        value: v,
        expected: check.claimedDigits,
        detail: { value: check.value, reference: check.reference },
      }
    }
    case 'word_distance': {
      const a = parseRef(check.a)
      const b = parseRef(check.b)
      const v = a && b ? wordDistance(corpus, a, b, check.unit, check) : null
      return {
        type: check.type,
        pass: v === check.expected,
        value: v ?? '—',
        expected: check.expected,
        detail: { a: check.a, b: check.b, unit: check.unit, position: check.position, spaces: check.spaces, small: check.small, basmala: check.basmala },
      }
    }
    case 'word_root': {
      const w = corpus.words.find((x) => x.surah === check.surah && x.ayah === check.ayah && x.word === check.word)
      const v = w?.root ?? '—'
      return { type: check.type, pass: v === check.expected, value: v, expected: check.expected, detail: { ref: `${check.surah}:${check.ayah}:${check.word}`, form: w?.form } }
    }
  }
}
