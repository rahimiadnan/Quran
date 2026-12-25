import type { Corpus } from './types'

/** Natural log of a large positive integer given as a decimal string. */
export function lnDigits(digits: string): number {
  const head = Number(`0.${digits.slice(0, 17)}`)
  return Math.log(head) + digits.length * Math.LN10
}

/** q114 (MATH §6.2): each chapter number followed by its verse count, concatenated. */
export function q114Digits(corpus: Corpus): string {
  return corpus.surahs.map((s) => `${s.id}${s.ayahCount}`).join('')
}

/** qv (MATH §8): verse counts of chapters 1..114, concatenated. */
export function qvDigits(corpus: Corpus): string {
  return corpus.surahs.map((s) => `${s.ayahCount}`).join('')
}

/** ln(2^29 · 3^57 · 7^28) (MATH eq. 29–30). */
export const LN_Q333667 = 29 * Math.log(2) + 57 * Math.log(3) + 28 * Math.log(7)

export interface GInputs {
  exponent?: number
  lnQ114?: number
}

/** MATH eq. 31: G = [ln(ln 28) · sqrt(ln q333667 / ln q114)]^28 */
export function gravity(corpus: Corpus, inputs: GInputs = {}): number {
  const lnQ114 = inputs.lnQ114 ?? lnDigits(q114Digits(corpus))
  const base = Math.log(Math.log(28)) * Math.sqrt(LN_Q333667 / lnQ114)
  return base ** (inputs.exponent ?? 28)
}

/**
 * MATH eq. 39 defines ℏ implicitly (ℏ appears on both sides). Solved for x = ln ℏ:
 * x = 114·( −ln(ln ln 28) + 2·( ln(ln 28) − ln(x + 114·ln R) ) ), R = ln q114 / ln qv.
 */
export function planck(corpus: Corpus): number {
  const lnR = Math.log(lnDigits(q114Digits(corpus)) / lnDigits(qvDigits(corpus)))
  const f = (x: number) =>
    114 * (-Math.log(Math.log(Math.log(28))) + 2 * (Math.log(Math.log(28)) - Math.log(x + 114 * lnR))) - x
  let lo = -114 * lnR + 1e-9
  let hi = 0
  for (let k = 0; k < 200; k++) {
    const mid = (lo + hi) / 2
    if (f(lo) * f(mid) <= 0) hi = mid
    else lo = mid
  }
  return Math.exp((lo + hi) / 2)
}

/** Number of leading significant digits that two values share. */
export function matchingSignificantDigits(a: number, b: number): number {
  if (Math.floor(Math.log10(Math.abs(a))) !== Math.floor(Math.log10(Math.abs(b)))) return 0
  const digits = (x: number) => Math.abs(x).toExponential(16).replace(/e.*$/, '').replace('.', '')
  const da = digits(a)
  const db = digits(b)
  let n = 0
  while (n < da.length && da[n] === db[n]) n++
  return n
}
