import type { GramNumber, Recipe } from '../engine'

/** The recipe fields a user can change; encoded in permalinks. */
export type RecipeOverrides = Partial<
  Pick<Recipe, 'number' | 'allowPrefixes' | 'allowSuffixPronouns' | 'includeCompounds' | 'includeBasmala11'>
>

const NUMBERS: GramNumber[] = ['S', 'D', 'P']

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(s: string): string {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

export function encodeOverrides(o: RecipeOverrides): string {
  return toBase64Url(JSON.stringify(o))
}

/** Decodes and validates overrides from a permalink; unknown or malformed fields are dropped. */
export function decodeOverrides(s: string | null): RecipeOverrides {
  if (!s) return {}
  let raw: unknown
  try {
    raw = JSON.parse(fromBase64Url(s))
  } catch {
    return {}
  }
  if (!raw || typeof raw !== 'object') return {}
  const r = raw as Record<string, unknown>
  const out: RecipeOverrides = {}
  if (r.number === 'any') out.number = 'any'
  else if (Array.isArray(r.number) && r.number.every((n) => NUMBERS.includes(n))) out.number = r.number as GramNumber[]
  if (r.allowPrefixes === 'any') out.allowPrefixes = 'any'
  else if (Array.isArray(r.allowPrefixes) && r.allowPrefixes.every((t) => typeof t === 'string' && /^[A-Z]{1,6}$/.test(t)))
    out.allowPrefixes = r.allowPrefixes as string[]
  for (const k of ['allowSuffixPronouns', 'includeCompounds', 'includeBasmala11'] as const) {
    if (typeof r[k] === 'boolean') out[k] = r[k] as boolean
  }
  return out
}
