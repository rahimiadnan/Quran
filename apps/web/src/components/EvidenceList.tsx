import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Corpus, Occurrence } from '../engine'
import { loadTranslation, useLoad } from '../lib/data'
import { ayahTokens, useLang } from '../lib/format'

const PAGE = 30
const loaders = { ms: () => loadTranslation('ms'), en: () => loadTranslation('en') }

function AyahView({ corpus, o }: { corpus: Corpus; o: Occurrence }) {
  const { t } = useTranslation()
  const lang = useLang()
  const trLang = lang === 'ms' ? 'ms' : 'en'
  const tr = useLoad(loaders[trLang], `translation-${trLang}`)
  const ayah = corpus.ayahs.find((a) => a.surah === o.surah && a.ayah === o.ayah)
  if (!ayah) return null
  const { tokens, prefix, map } = ayahTokens(corpus, ayah)
  const hit = new Set(map.get(o.word) ?? [])
  return (
    <div className="mt-2 rounded-xl bg-navy-2/70 p-3">
      <p dir="rtl" lang="ar" className="font-arabic text-xl leading-loose">
        {tokens.map((tok, i) => (
          <span key={i} className={i < prefix ? 'text-muted' : hit.has(i) ? 'rounded bg-gold/30 px-0.5 text-gold' : ''}>
            {tok}{' '}
          </span>
        ))}
      </p>
      {tr.status === 'ready' && (
        <p className="mt-2 text-sm text-muted">
          <span className="font-semibold">{t('claim.translation')}: </span>
          {tr.data.get(`${o.surah}:${o.ayah}`)}
        </p>
      )}
    </div>
  )
}

/** Every candidate word, counted first, with exclusion reasons; each row opens its verse. */
export function EvidenceList({ corpus, occurrences }: { corpus: Corpus; occurrences: Occurrence[] }) {
  const { t } = useTranslation()
  const [limit, setLimit] = useState(PAGE)
  const [open, setOpen] = useState<string | null>(null)
  const sorted = [...occurrences].sort((a, b) => Number(b.included) - Number(a.included))
  const counted = occurrences.filter((o) => o.included).length
  return (
    <div>
      <p className="mb-2 text-sm text-muted">
        {t('claim.evidenceHelp')} {t('claim.included')}: {counted} · {t('claim.excluded')}: {occurrences.length - counted}
      </p>
      <ul className="divide-y divide-white/5" data-testid="evidence">
        {sorted.slice(0, limit).map((o) => (
          <li key={o.ref} className="py-1.5">
            <button
              type="button"
              aria-expanded={open === o.ref}
              onClick={() => setOpen(open === o.ref ? null : o.ref)}
              className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 text-start"
            >
              <span aria-hidden="true" className={o.included ? 'text-teal' : 'text-rose'}>
                {o.included ? '●' : '○'}
              </span>
              <span className="w-20 font-mono text-xs text-muted" dir="ltr">
                {o.ref}
              </span>
              <span lang="ar" dir="rtl" className={`font-arabic text-xl ${o.included ? '' : 'line-through decoration-rose/70'}`}>
                {o.form}
              </span>
              <span className="sr-only">{o.included ? t('claim.included') : t('claim.excluded')}</span>
              {o.reasons.map((r) => (
                <span key={r} className="rounded-full bg-rose/15 px-2 py-0.5 text-[11px] text-rose">
                  {t(`reasons.${r}`)}
                </span>
              ))}
            </button>
            {open === o.ref && <AyahView corpus={corpus} o={o} />}
          </li>
        ))}
      </ul>
      {limit < sorted.length && (
        <button type="button" onClick={() => setLimit(limit + PAGE * 3)} className="mt-3 rounded-full border border-white/15 px-4 py-1.5 text-sm hover:border-teal">
          {t('common.showMore')} ({sorted.length - limit})
        </button>
      )}
    </div>
  )
}
