import moodsFile from '../../../../data/curated/moods.json'
import type { Localized } from '../engine/types'

export interface Mood {
  id: string
  emoji: string
  label: Localized
  lead: Localized
  refs: string[]
}
export interface Dua {
  ref: string
  label: Localized
}

const file = moodsFile as unknown as { moods: Mood[]; duas: Dua[] }
export const MOODS = file.moods
export const DUAS = file.duas

function hash(s: string): number {
  let h = 2166136261
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  return h
}

/** The verse of the day for a mood: the same all day, a different one tomorrow, cycling through the list. */
export function verseOfDay(mood: Mood, day: number, offset = 0): string {
  const n = mood.refs.length
  return mood.refs[(((hash(mood.id) + day + offset) % n) + n) % n]
}
