export function parseVerseRange(ref: string): { surah: number; from: number; to: number } | null {
  const m = /^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/.exec(ref)
  if (!m) return null
  const from = Number(m[2])
  return { surah: Number(m[1]), from, to: m[3] ? Number(m[3]) : from }
}

export const quranUrl = (ref: string) => `https://quran.com/${ref.replace(':', '/')}`
