// Same rules as scripts/qdata/text.py. Derived views only; stored text is never changed.
const MARKS = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g

export function stripMarks(text: string | null | undefined): string {
  return (text ?? '').replace(MARKS, '')
}

/** Comparable form for matching targets: marks removed, alif wasla treated as alif. */
export function normalize(text: string | null | undefined): string {
  return stripMarks(text).replace(/\u0671/g, '\u0627')
}

/** Written letters only (consonant skeleton), spaces dropped. */
export function skeletonLetters(text: string): string[] {
  return [...normalize(text).replace(/\s+/g, '')]
}

export const HIJAAI = [...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي']
export const ABJAD = [...'ابجدهوزحطيكلمنسعفصقرشتثخذضظغ']

export function letterPosition(letter: string, order: 'hijaai' | 'abjad'): number {
  return (order === 'hijaai' ? HIJAAI : ABJAD).indexOf(letter) + 1
}
