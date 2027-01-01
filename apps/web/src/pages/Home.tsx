import { useTranslation } from 'react-i18next'
import { Card } from '../components/ui'
import { CLAIMS, useCorpus } from '../lib/data'
import { fmt, useLang } from '../lib/format'
import { href } from '../lib/router'

const ENTRIES = [
  { key: 'rasa', to: 'rasa', ready: true },
  { key: 'hafazan', to: 'hafazan', ready: true },
  { key: 'kosa', to: 'kosa', ready: true },
  { key: 'verify', to: 'claims', ready: true },
  { key: 'cerap', to: 'cerap', ready: true },
  { key: 'map', to: 'tawafuq', ready: true },
  { key: 'ask', to: 'ask', ready: true },
  { key: 'discover', to: 'discover', ready: true },
  { key: 'scan', to: 'scan', ready: true },
  { key: 'signs', to: 'signs', ready: true },
] as const

export function Home() {
  const { t } = useTranslation()
  const lang = useLang()
  const corpus = useCorpus()
  return (
    <div className="flex flex-col justify-center py-6 sm:py-12">
      <h1 className="text-gradient text-4xl font-extrabold leading-tight sm:text-6xl">{t('home.title')}</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">{t('app.tagline')}</p>
      <p className="mt-2 max-w-2xl text-muted">{t('home.lead')}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href={href('learn/1')} className="rounded-full bg-gradient-to-r from-gold to-[#f3c873] px-5 py-2.5 font-bold text-navy">
          {t('home.start')}
        </a>
        <a href={href('claims')} className="rounded-full border border-white/20 px-5 py-2.5 font-semibold hover:border-teal">
          {t('home.browse')}
        </a>
      </div>
      {corpus.status === 'ready' && (
        <p className="mt-4 text-sm text-muted">
          {t('home.stats', { claims: CLAIMS.length, words: fmt(corpus.data.words.length, lang), ayahs: fmt(corpus.data.ayahs.length, lang) })}
        </p>
      )}
      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ENTRIES.map((e) => (
          <li key={e.key}>
            <Card className="h-full">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-gold">
                  {e.ready ? <a href={href(e.to)}>{t(`home.entries.${e.key}.title`)}</a> : t(`home.entries.${e.key}.title`)}
                </h2>
                {!e.ready && (
                  <span className="rounded-full border border-rose/50 bg-rose/15 px-2 py-0.5 text-xs text-rose">{t('home.comingSoon')}</span>
                )}
              </div>
              <p className="mt-2 text-sm text-muted">{t(`home.entries.${e.key}.desc`)}</p>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  )
}
