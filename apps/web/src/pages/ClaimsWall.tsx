import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FlagChip, PageHeader, VerdictBadge } from '../components/ui'
import { evaluateClaim, type ClaimResult, type Flag, type Verdict } from '../engine'
import { CLAIMS, useCorpus } from '../lib/data'
import { loc, useLang } from '../lib/format'
import { href } from '../lib/router'
import { VERDICT_STYLE } from '../lib/verdicts'

const SOURCES = ['ART', 'MATH', 'TWF', 'WEB'] as const
const VERDICTS = Object.keys(VERDICT_STYLE) as Verdict[]
const FLAGS: Flag[] = ['overstated_precision', 'label_error', 'data_typo', 'free_parameter']
const CATEGORIES = [...new Set(CLAIMS.map((c) => c.category))]

function Filter({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  const { t } = useTranslation()
  return (
    <label className="flex flex-col gap-1 text-xs text-muted">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className="rounded-lg border border-white/15 bg-navy-2 px-2 py-1.5 text-sm text-parchment">
        <option value="">{t('claims.filters.all')}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export function ClaimsWall() {
  const { t } = useTranslation()
  const lang = useLang()
  const corpus = useCorpus()
  const [f, setF] = useState({ source: '', verdict: '', flag: '', category: '' })
  const results = useMemo(() => {
    if (corpus.status !== 'ready') return new Map<string, ClaimResult>()
    return new Map(CLAIMS.map((c) => [c.id, evaluateClaim(corpus.data, c, [], { chance: false })]))
  }, [corpus])
  const shown = CLAIMS.filter((c) => {
    const r = results.get(c.id)
    if (f.source && c.source !== f.source) return false
    if (f.category && c.category !== f.category) return false
    if (f.verdict && r?.verdict !== f.verdict) return false
    if (f.flag && !r?.flags.some((x) => x.flag === f.flag)) return false
    return true
  })
  return (
    <div>
      <PageHeader title={t('claims.title')} lead={t('claims.lead')} />
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Filter label={t('claims.filters.source')} value={f.source} onChange={(v) => setF({ ...f, source: v })} options={SOURCES.map((s) => ({ value: s, label: t(`sources.${s}`) }))} />
        <Filter label={t('claims.filters.verdict')} value={f.verdict} onChange={(v) => setF({ ...f, verdict: v })} options={VERDICTS.map((v) => ({ value: v, label: t(`verdict.${v}`) }))} />
        <Filter label={t('claims.filters.flag')} value={f.flag} onChange={(v) => setF({ ...f, flag: v })} options={FLAGS.map((v) => ({ value: v, label: t(`flag.${v}`) }))} />
        <Filter label={t('claims.filters.category')} value={f.category} onChange={(v) => setF({ ...f, category: v })} options={CATEGORIES.map((v) => ({ value: v, label: t(`category.${v}`) }))} />
      </div>
      <p className="mb-3 text-sm text-muted" aria-live="polite">
        {t('claims.count', { n: shown.length })}
      </p>
      {shown.length === 0 && <p className="text-muted">{t('claims.none')}</p>}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((c) => {
          const r = results.get(c.id)
          return (
            <li key={c.id}>
              <a href={href(`claim/${c.id}`)} data-testid={`claim-card-${c.id}`} className="flex h-full flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition hover:border-teal/60">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span className="rounded-full bg-white/10 px-2 py-0.5">{t(`sources.${c.source}`)}</span>
                  <span>{t(`category.${c.category}`)}</span>
                </div>
                <h2 className="font-bold leading-snug">{loc(c.title, lang)}</h2>
                <p className="line-clamp-3 text-sm text-muted" lang="en">
                  “{c.quote}”
                </p>
                <div className="mt-auto flex flex-wrap gap-1.5">
                  {r ? <VerdictBadge verdict={r.verdict} /> : <span className="h-5 w-24 animate-pulse rounded-full bg-white/10" />}
                  {r?.flags.map((x) => <FlagChip key={x.flag} flag={x.flag} auto={x.auto} />)}
                </div>
              </a>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
