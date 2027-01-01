import { useTranslation } from 'react-i18next'
import type { Corpus } from '../engine'
import { loadTranslation, useLoad } from '../lib/data'
import { ayahTokens, useLang } from '../lib/format'
import { parseVerseRange, quranUrl } from '../lib/verses'

const translations = { ms: () => loadTranslation('ms'), en: () => loadTranslation('en') }

/** Verbatim Tanzil text of a verse range with its translation; `highlight` marks QAC word numbers per verse. */
export function VerseBlock({
  corpus,
  reference,
  highlight,
  showRef = true,
  translation = true,
}: {
  corpus: Corpus
  reference: string
  highlight?: (ayah: number) => number[]
  showRef?: boolean
  translation?: boolean
}) {
  const { t } = useTranslation()
  const lang = useLang()
  const trLang = lang === 'ms' ? 'ms' : 'en'
  const tr = useLoad(translations[trLang], `translation-${trLang}`)
  const r = parseVerseRange(reference)
  if (!r) return null
  const ayahs = corpus.ayahs.filter((a) => a.surah === r.surah && a.ayah >= r.from && a.ayah <= r.to)
  const surah = corpus.surahs[r.surah - 1]
  return (
    <div className="space-y-2">
      {ayahs.map((a) => {
        const { tokens, prefix, map } = ayahTokens(corpus, a)
        const hit = new Set((highlight?.(a.ayah) ?? []).flatMap((w) => map.get(w) ?? []))
        return (
          <div key={a.ayah} className="rounded-xl bg-navy-2/70 p-3">
            <p dir="rtl" lang="ar" className="font-arabic text-2xl leading-loose">
              {tokens.slice(prefix).map((tok, i) => (
                <span key={i} className={hit.has(i + prefix) ? 'rounded bg-gold/30 px-0.5 text-gold' : ''}>
                  {tok}{' '}
                </span>
              ))}
              <span className="text-base text-muted">﴿{a.ayah}﴾</span>
            </p>
            {translation && tr.status === 'ready' && <p className="mt-2 text-sm text-muted">{tr.data.get(`${a.surah}:${a.ayah}`)}</p>}
          </div>
        )
      })}
      {showRef && surah && (
        <p className="flex flex-wrap justify-between gap-2 text-xs text-muted">
          <span>
            {surah.nameTranslit} ({reference})
          </span>
          <a href={quranUrl(reference)} target="_blank" rel="noopener noreferrer" className="text-teal underline">
            {t('verse.listen')}
          </a>
        </p>
      )}
    </div>
  )
}
