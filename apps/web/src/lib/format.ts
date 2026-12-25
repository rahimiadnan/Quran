import { useTranslation } from 'react-i18next'
import { normalize, type Ayah, type Corpus, type Localized } from '../engine'

export type Lang = 'ms' | 'en' | 'ar'

export function useLang(): Lang {
  const { i18n } = useTranslation()
  const l = i18n.resolvedLanguage
  return l === 'en' || l === 'ar' ? l : 'ms'
}

/** Picks the localized string; Arabic falls back to English where content has no Arabic. */
export function loc(text: Localized & { ar?: string }, lang: Lang): string {
  if (lang === 'ar') return text.ar ?? text.en
  return text[lang]
}

const LOCALES: Record<Lang, string> = { ms: 'ms-MY', en: 'en-GB', ar: 'ar-u-nu-latn' }

export function fmt(n: number, lang: Lang, maxFraction = 0): string {
  return new Intl.NumberFormat(LOCALES[lang], { maximumFractionDigits: maxFraction }).format(n)
}

export function fmtSci(n: number): string {
  const [m, e] = n.toExponential(12).split('e')
  return `${m.replace(/0+$/, '').replace(/\.$/, '')} × 10${toSuperscript(e)}`
}

function toSuperscript(exp: string): string {
  const map: Record<string, string> = { '-': '⁻', '+': '', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
  return [...exp].map((c) => map[c] ?? c).join('')
}

/**
 * Splits the verbatim Tanzil ayah text into tokens and returns, for each QAC word number,
 * the token indices it covers (Tanzil and QAC differ on a few word boundaries).
 */
export function ayahTokens(corpus: Corpus, ayah: Ayah): { tokens: string[]; prefix: number; map: Map<number, number[]> } {
  const tokens = ayah.text.split(' ')
  const prefix = ayah.basmalaPrefixWords
  const words = corpus.words.filter((w) => w.surah === ayah.surah && w.ayah === ayah.ayah)
  const map = new Map<number, number[]>()
  let t = prefix
  for (const w of words) {
    const target = normalize(w.form).replace(/\s+/g, '')
    const covered = [t]
    let acc = normalize(tokens[t] ?? '')
    while (acc !== target && covered.length < 3 && t + covered.length < tokens.length) {
      acc += normalize(tokens[t + covered.length])
      covered.push(t + covered.length)
    }
    if (acc !== target) covered.splice(1)
    map.set(w.word, covered)
    t += covered.length
  }
  return { tokens, prefix, map }
}
