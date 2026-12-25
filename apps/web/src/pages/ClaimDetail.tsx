import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatedNumber } from '../components/AnimatedNumber'
import { BalanceScale } from '../components/BalanceScale'
import { ChanceMeter } from '../components/ChanceMeter'
import { EvidenceList } from '../components/EvidenceList'
import { RecipeControls } from '../components/RecipeControls'
import { Ribbon112 } from '../components/Ribbon112'
import { SurahBarcode } from '../components/SurahBarcode'
import { Card, CardTitle, ErrorNote, FlagChip, Loading, VerdictBadge } from '../components/ui'
import { applyOverride, evaluateClaim, runCheck, withDefaults, type CheckResult, type Claim, type Corpus } from '../engine'
import { CLAIMS, CONTROL_PAIRS, useCorpus } from '../lib/data'
import { fmt, fmtSci, loc, useLang, type Lang } from '../lib/format'
import { decodeOverrides, encodeOverrides, type RecipeOverrides } from '../lib/permalink'
import { href, replaceQuery, useRoute } from '../lib/router'

const LAB_CLAIMS = new Set(['math-gravity', 'math-planck', 'math-speed-of-light'])

function formatValue(v: CheckResult['value'], lang: Lang): string {
  if (typeof v === 'boolean') return v ? '✓' : '✗'
  if (typeof v === 'string') return v
  if (v !== 0 && (Math.abs(v) < 1e-3 || Math.abs(v) >= 1e12)) return fmtSci(v)
  return fmt(v, lang, Number.isInteger(v) ? 0 : 10)
}

function ChecksTable({ checks }: { checks: CheckResult[] }) {
  const { t } = useTranslation()
  const lang = useLang()
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-start text-xs text-muted">
          <tr>
            <th className="py-1 text-start font-normal">{t('claim.checks')}</th>
            <th className="py-1 text-start font-normal">{t('claim.value')}</th>
            <th className="py-1 text-start font-normal">{t('claim.expected')}</th>
            <th className="py-1 font-normal">
              <span className="sr-only">{t('claim.verdict')}</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {checks.map((c, i) => (
            <tr key={i}>
              <td className="py-1.5 pe-3">
                {t(`check.${c.type}`)}
                {typeof c.detail?.expr === 'string' && (
                  <span className="ms-2 font-mono text-xs text-muted" dir="ltr">
                    {c.detail.expr}
                  </span>
                )}
              </td>
              <td className="py-1.5 pe-3 font-mono" dir="ltr">
                {formatValue(c.value, lang)}
              </td>
              <td className="py-1.5 pe-3 font-mono text-muted" dir="ltr">
                {formatValue(c.expected, lang)}
              </td>
              <td className={`py-1.5 text-xs font-semibold ${c.type === 'sig_figs' ? 'text-muted' : c.pass ? 'text-teal' : 'text-rose'}`}>
                {c.type === 'sig_figs' ? t('claim.info') : c.pass ? t('claim.pass') : t('claim.fail')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Permalink({ id, overrides }: { id: string; overrides: RecipeOverrides }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  const q = Object.keys(overrides).length ? { r: encodeOverrides(overrides) } : undefined
  const url = `${window.location.origin}${window.location.pathname}${href(`claim/${id}`, q)}`
  return (
    <div className="flex flex-wrap gap-2">
      <label className="sr-only" htmlFor="permalink">
        {t('claim.permalink')}
      </label>
      <input id="permalink" data-testid="permalink" readOnly value={url} dir="ltr" className="min-w-0 flex-1 rounded-lg border border-white/15 bg-navy-2 px-2 py-1.5 font-mono text-xs" />
      <button
        type="button"
        onClick={() => void navigator.clipboard?.writeText(url).then(() => setCopied(true))}
        className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold hover:border-teal"
      >
        {copied ? t('claim.copied') : t('claim.copy')}
      </button>
    </div>
  )
}

function Detail({ corpus, claim }: { corpus: Corpus; claim: Claim }) {
  const { t } = useTranslation()
  const lang = useLang()
  const route = useRoute()
  const overrides = useMemo(() => decodeOverrides(route.query.get('r')), [route])
  const official = useMemo(() => evaluateClaim(corpus, claim, CONTROL_PAIRS), [corpus, claim])
  const countChecks = useMemo(() => claim.checks.filter((c) => c.type === 'count'), [claim])
  const live = useMemo(
    () => applyOverride(countChecks, { recipe: overrides }).map((c) => runCheck(corpus, c)),
    [corpus, countChecks, overrides],
  )
  const base = countChecks[0]?.type === 'count' ? withDefaults(countChecks[0].recipe) : null
  const setOverrides = (o: RecipeOverrides) =>
    replaceQuery(`claim/${claim.id}`, Object.keys(o).length ? { r: encodeOverrides(o) } : {})
  const isPair = live.length === 2
  const targetOf = (i: number) => {
    const c = countChecks[i]
    return c?.type === 'count' ? (c.recipe.target ?? '') : ''
  }

  return (
    <article className="space-y-5">
      <header>
        <a href={href('claims')} className="text-sm text-muted hover:text-parchment">
          ← {t('nav.claims')}
        </a>
        <h1 className="text-gradient mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">{loc(claim.title, lang)}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <VerdictBadge verdict={official.verdict} large />
          {official.flags.map((f) => (
            <FlagChip key={f.flag} flag={f.flag} auto={f.auto} />
          ))}
          <span className="text-xs text-muted">{t(`category.${claim.category}`)}</span>
        </div>
      </header>

      <Card>
        <CardTitle>{t('claim.quote')}</CardTitle>
        <blockquote lang="en" className="border-s-4 border-gold/60 ps-4 text-lg italic">
          “{claim.quote}”
        </blockquote>
        <p className="mt-2 text-sm text-muted">
          — {t(`sources.${claim.source}`)}
          {claim.page && `, ${t('common.sourcePage', { page: claim.page })}`}
        </p>
        {claim.declared && <p className="mt-3 rounded-xl bg-white/5 p-3 text-sm">{loc(claim.declared.reason, lang)}</p>}
        {official.flags.some((f) => f.reason) && (
          <ul className="mt-3 space-y-1 text-sm">
            {official.flags
              .filter((f) => f.reason)
              .map((f) => (
                <li key={f.flag}>
                  <span className="font-semibold text-rose">{t(`flag.${f.flag}`)}:</span> {loc(f.reason!, lang)}
                </li>
              ))}
          </ul>
        )}
        {claim.note && (
          <p className="mt-3 text-sm text-muted">
            <span className="font-semibold text-parchment">{t('claim.note')}:</span> {loc(claim.note, lang)}
          </p>
        )}
      </Card>

      {base && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_1fr]">
          <Card>
            <CardTitle>{t('claim.recipe')}</CardTitle>
            <p className="mb-2 text-xs text-muted">{t('claim.recipeHelp')}</p>
            <p className="mb-2 font-arabic text-xl" lang="ar" dir="rtl">
              {countChecks.map((_, i) => targetOf(i)).join(' · ')}
            </p>
            <RecipeControls base={base} value={overrides} onChange={setOverrides} />
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => setOverrides({})} className="rounded-full border border-white/15 px-3 py-1.5 text-xs hover:border-teal">
                {t('claim.reset')}
              </button>
            </div>
            <div className="mt-3">
              <Permalink id={claim.id} overrides={overrides} />
            </div>
          </Card>
          <Card>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm text-muted">{t('claim.yourCount')}</p>
                <AnimatedNumber value={live[0].value as number} testId="live-count" className="text-gradient text-6xl font-extrabold sm:text-7xl" />
                {isPair && (
                  <span className="ms-3 text-4xl font-extrabold text-gold">
                    / <AnimatedNumber value={live[1].value as number} testId="live-count-2" />
                  </span>
                )}
              </div>
              <div className="text-end">
                <p className="text-sm text-muted">{t('claim.claimed')}</p>
                <p className="text-3xl font-bold">{live.map((c) => fmt(c.expected as number, lang)).join(' / ')}</p>
              </div>
            </div>
            <p className="mt-2 text-xs text-muted">{t('claim.official')}</p>
            {isPair && (
              <div className="mt-4">
                <BalanceScale left={live[0].value as number} right={live[1].value as number} leftLabel={targetOf(0)} rightLabel={targetOf(1)} />
              </div>
            )}
            <div className="mt-4">
              <SurahBarcode occurrences={live.flatMap((c) => c.occurrences ?? [])} />
            </div>
          </Card>
        </div>
      )}

      {claim.id.startsWith('art-112') && (
        <Card>
          <Ribbon112 corpus={corpus} />
        </Card>
      )}
      {LAB_CLAIMS.has(claim.id) && (
        <a href={href('lab')} className="inline-block rounded-full border border-gold/60 px-4 py-2 text-sm font-semibold text-gold hover:bg-gold/10">
          {t('claim.openLab')} →
        </a>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {official.checks.length > 0 && (
          <Card>
            <CardTitle>{t('claim.checks')}</CardTitle>
            <ChecksTable checks={official.checks} />
          </Card>
        )}
        <Card>
          <CardTitle>{t('claim.chance')}</CardTitle>
          <ChanceMeter chance={official.chance} />
        </Card>
      </div>

      {official.variants.length > 0 && (
        <Card>
          <CardTitle>{t('claim.variants')}</CardTitle>
          <ul className="divide-y divide-white/5 text-sm">
            {official.variants.map((v, i) => (
              <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>{loc(v.label, lang)}</span>
                <span className="flex items-center gap-3">
                  <span className="font-mono" dir="ltr">
                    {v.checks
                      .filter((c) => c.type !== 'divisible' && c.type !== 'sig_figs')
                      .map((c) => formatValue(c.value, lang))
                      .join(' / ')}
                  </span>
                  <span className={`text-xs font-semibold ${v.pass ? 'text-teal' : 'text-rose'}`}>{v.pass ? t('claim.pass') : t('claim.fail')}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {live.length > 0 && (
        <Card>
          <CardTitle>{t('claim.evidence')}</CardTitle>
          {live.map((c, i) => (
            <div key={i} className={i ? 'mt-6' : ''}>
              {isPair && (
                <h3 className="mb-1 font-arabic text-xl" lang="ar" dir="rtl">
                  {targetOf(i)}
                </h3>
              )}
              <EvidenceList corpus={corpus} occurrences={c.occurrences ?? []} />
            </div>
          ))}
        </Card>
      )}
    </article>
  )
}

export function ClaimDetail({ id }: { id: string }) {
  const { t } = useTranslation()
  const corpus = useCorpus()
  const claim = CLAIMS.find((c) => c.id === id)
  if (!claim) return <p className="text-muted">{t('common.notFound')}</p>
  if (corpus.status === 'loading') return <Loading />
  if (corpus.status === 'error') return <ErrorNote error={corpus.error} />
  return <Detail corpus={corpus.data} claim={claim} />
}
