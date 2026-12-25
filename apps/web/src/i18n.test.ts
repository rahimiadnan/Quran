import { describe, expect, it } from 'vitest'
import i18n, { DEFAULT_LANGUAGE, directionFor, LANGUAGES, resources } from './i18n'

function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  )
}

describe('i18n', () => {
  it('defaults to Bahasa Melayu', () => {
    expect(DEFAULT_LANGUAGE).toBe('ms')
    expect(i18n.language).toBe('ms')
  })

  it('has the same keys in every locale', () => {
    const reference = keys(resources.ms.common).sort()
    for (const lng of LANGUAGES) expect(keys(resources[lng].common).sort()).toEqual(reference)
  })

  it('uses RTL only for Arabic', () => {
    expect(directionFor('ar')).toBe('rtl')
    expect(directionFor('ms')).toBe('ltr')
    expect(directionFor('en')).toBe('ltr')
  })
})
