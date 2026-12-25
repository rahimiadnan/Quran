import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import ms from '../../../locales/ms/common.json'
import en from '../../../locales/en/common.json'
import ar from '../../../locales/ar/common.json'

export const LANGUAGES = ['ms', 'en', 'ar'] as const
export type Language = (typeof LANGUAGES)[number]
export const DEFAULT_LANGUAGE: Language = 'ms'
const RTL: ReadonlySet<string> = new Set(['ar'])
const STORAGE_KEY = 'lang'

export const resources = {
  ms: { common: ms },
  en: { common: en },
  ar: { common: ar },
}

export function directionFor(lng: string): 'rtl' | 'ltr' {
  return RTL.has(lng) ? 'rtl' : 'ltr'
}

function applyDocumentLanguage(lng: string) {
  document.documentElement.lang = lng
  document.documentElement.dir = directionFor(lng)
}

function initialLanguage(): Language {
  const saved = globalThis.localStorage?.getItem(STORAGE_KEY)
  return LANGUAGES.includes(saved as Language) ? (saved as Language) : DEFAULT_LANGUAGE
}

i18n.on('languageChanged', (lng) => {
  applyDocumentLanguage(lng)
  globalThis.localStorage?.setItem(STORAGE_KEY, lng)
})

void i18n.use(initReactI18next).init({
  resources,
  lng: initialLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: [...LANGUAGES],
  defaultNS: 'common',
  interpolation: { escapeValue: false },
})
applyDocumentLanguage(i18n.language)

export default i18n
