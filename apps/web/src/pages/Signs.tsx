import { useEffect, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardTitle, ErrorNote, Loading, PageHeader } from '../components/ui'
import type { Corpus } from '../engine'
import { loadTranslation, useCorpus, useLoad } from '../lib/data'
import { ayahTokens, fmt, loc, useLang } from '../lib/format'
import { href, replaceQuery, useRoute } from '../lib/router'
import { keyWords, quranComUrl, rootStats, signAyahs, SIGN_FIELDS, SIGN_LABELS, SIGNS, type Sign, type SignLabel } from '../signs/signs'

const LABEL_STYLE: Record<SignLabel, string> = {
  descriptive: 'border-teal/50 bg-teal/15 text-teal',
  interpretive: 'border-gold/50 bg-gold/15 text-gold',
  disputed: 'border-rose/50 bg-rose/15 text-rose',
}

function LabelBadge({ label }: { label: SignLabel }) {
  const { t } = useTranslation()
  return (
    <span data-testid="sign-label" data-label={label} className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold ${LABEL_STYLE[label]}`}>
      {t(`signs.labels.${label}.name`)}
    </span>
  )
}

const translations = { ms: () => loadTranslation('ms'), en: () => loadTranslation('en') }

function Chip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold transition hover:border-teal aria-pressed:border-teal aria-pressed:bg-teal aria-pressed:text-navy"
    >
      {children}
    </button>
  )
}

function SignList({ corpus }: { corpus: Corpus | null }) {
  const { t } = useTranslation()
  const lang = useLang()
  const route = useRoute()
  const field = route.query.get('f') ?? ''
  const label = route.query.get('l') ?? ''
  const set = (f: string, l: string) => replaceQuery('signs', { ...(f ? { f } : {}), ...(l ? { l } : {}) })
  const shown = SIGNS.filter((s) => (!field || s.field === field) && (!label || s.label === label))
  return (
    <>
      <Card>
        <CardTitle>{t('signs.legend')}</CardTitle>
        <ul className="grid gap-3 text-sm sm:grid-cols-3">
          {SIGN_LABELS.map((l) => (
            <li key={l}>
              <LabelBadge label={l} />
              <p className="mt-1 text-muted">{t(`signs.labels.${l}.desc`)}</p>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <fieldset>
          <legend className="mb-1.5 text-sm">{t('signs.field')}</legend>
          <div className="flex flex-wrap gap-1.5">
            <Chip pressed={!field} onClick={() => set('', label)}>
              {t('claims.filters.all')} ({SIGNS.length})
            </Chip>
            {SIGN_FIELDS.map((f) => (
              <Chip key={f} pressed={field === f} onClick={() => set(f, label)}>
                {t(`signs.fields.${f}`)} ({SIGNS.filter((s) => s.field === f).length})
              </Chip>
            ))}
          </div>
        </fieldset>
        <fieldset className="mt-3">
          <legend className="mb-1.5 text-sm">{t('signs.label')}</legend>
          <div className="flex flex-wrap gap-1.5">
            <Chip pressed={!label} onClick={() => set(field, '')}>
              {t('claims.filters.all')}
            </Chip>
            {SIGN_LABELS.map((l) => (
              <Chip key={l} pressed={label === l} onClick={() => set(field, l)}>
                {t(`signs.labels.${l}.name`)} ({SIGNS.filter((s) => s.label === l && (!field || s.field === field)).length})
              </Chip>
            ))}
          </div>
        </fieldset>
      </Card>
      <p className="text-sm text-muted" aria-live="polite">
        {t('signs.count', { n: shown.length })}
      </p>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((s) => {
          const key = corpus ? keyWords(corpus, s)[0] : undefined
          return (
            <li key={s.id}>
              <a href={href(`signs/${s.id}`)} data-testid={`sign-card-${s.id}`} className="flex h-full flex-col gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition hover:border-teal/60">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span className="rounded-full bg-white/10 px-2 py-0.5">{t(`signs.fields.${s.field}`)}</span>
                  <LabelBadge label={s.label} />
                </div>
                <h2 className="font-bold leading-snug">{loc(s.title, lang)}</h2>
                <p className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-xs text-muted" dir="ltr">
                    {s.ref}
                  </span>
                  {key && (
                    <span lang="ar" dir="rtl" className="font-arabic text-xl text-gold">
                      {key.form}
                    </span>
                  )}
                </p>
                <p className="line-clamp-3 text-sm text-muted">{loc(s.claim, lang)}</p>
              </a>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function SignDetail({ corpus, sign }: { corpus: Corpus; sign: Sign }) {
  const { t } = useTranslation()
  const lang = useLang()
  const trLang = lang === 'ms' ? 'ms' : 'en'
  const tr = useLoad(translations[trLang], `translation-${trLang}`)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [sign.id])
  const ayahs = signAyahs(corpus, sign)
  const keys = keyWords(corpus, sign)
  const stats = rootStats(corpus, sign.root)
  return (
    <div className="space-y-5">
      <a href={href('signs')} className="text-sm text-teal">
        ← {t('signs.back')}
      </a>
      <header>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="rounded-full bg-white/10 px-2 py-0.5">{t(`signs.fields.${sign.field}`)}</span>
          <LabelBadge label={sign.label} />
        </div>
        <h1 ref={heading} tabIndex={-1} className="text-gradient mt-2 text-3xl font-extrabold leading-tight outline-none">
          {loc(sign.title, lang)}
        </h1>
        <p className="mt-1 font-mono text-sm text-muted" dir="ltr">
          {t('signs.quran')} {sign.ref}
        </p>
      </header>

      <Card>
        <CardTitle>{t('signs.passage')}</CardTitle>
        <div className="space-y-3">
          {ayahs.map((a) => {
            const { tokens, prefix, map } = ayahTokens(corpus, a)
            const hit = new Set(keys.filter((w) => w.ayah === a.ayah).flatMap((w) => map.get(w.word) ?? []))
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
                {tr.status === 'ready' && <p className="mt-2 text-sm text-muted">{tr.data.get(`${a.surah}:${a.ayah}`)}</p>}
              </div>
            )
          })}
        </div>
        <p className="mt-2 text-xs text-muted">{t('signs.textNote')}</p>
      </Card>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardTitle>{t('signs.claim')}</CardTitle>
          <p className="text-sm leading-relaxed">{loc(sign.claim, lang)}</p>
        </Card>
        <Card>
          <CardTitle>{t('signs.reading')}</CardTitle>
          <p className="text-sm leading-relaxed">{loc(sign.reading, lang)}</p>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
            <LabelBadge label={sign.label} />
            {t(`signs.labels.${sign.label}.desc`)}
          </p>
        </Card>
      </div>

      <Card>
        <CardTitle>{t('signs.live')}</CardTitle>
        <p className="text-sm">
          {t('signs.rootLine', { count: fmt(stats.count, lang), surahs: stats.surahs })}{' '}
          <span lang="ar" dir="rtl" className="font-arabic text-xl text-gold" data-testid="sign-root">
            {[...sign.root].join(' ')}
          </span>
        </p>
        <ul className="mt-2 flex flex-wrap gap-2" aria-label={t('signs.lemmas')}>
          {stats.lemmas.slice(0, 8).map((l) => (
            <li key={l.lemma}>
              <a href={href('ask', { q: l.lemma })} className="inline-flex items-baseline gap-1.5 rounded-full border border-white/15 px-3 py-1 hover:border-teal">
                <span lang="ar" dir="rtl" className="font-arabic text-lg">
                  {l.lemma}
                </span>
                <span className="text-xs text-muted">{fmt(l.count, lang)}×</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted">{t('signs.askHint')}</p>
      </Card>

      <Card>
        <CardTitle>{t('signs.sources')}</CardTitle>
        <ul className="space-y-1 text-sm">
          <li>
            <a href={sign.source.url} target="_blank" rel="noopener noreferrer" className="text-teal underline">
              {sign.source.name}
            </a>{' '}
            <span className="text-muted">— {t('signs.sourceNote')}</span>
          </li>
          <li>
            <a href={quranComUrl(sign.ref)} target="_blank" rel="noopener noreferrer" className="text-teal underline">
              Quran.com {sign.ref}
            </a>
          </li>
          {sign.claimId && (
            <li>
              <a href={href(`claim/${sign.claimId}`)} className="text-teal underline">
                {t('signs.relatedClaim')}
              </a>
            </li>
          )}
        </ul>
      </Card>
    </div>
  )
}

export function Signs({ id }: { id?: string }) {
  const { t } = useTranslation()
  const corpus = useCorpus()
  const sign = id ? SIGNS.find((s) => s.id === id) : undefined
  if (id) {
    if (!sign) return <p className="text-muted">{t('common.notFound')}</p>
    if (corpus.status === 'loading') return <Loading />
    if (corpus.status === 'error') return <ErrorNote error={corpus.error} />
    return <SignDetail corpus={corpus.data} sign={sign} />
  }
  return (
    <div className="space-y-5">
      <PageHeader title={t('signs.title')} lead={t('signs.lead')} />
      <SignList corpus={corpus.status === 'ready' ? corpus.data : null} />
    </div>
  )
}
