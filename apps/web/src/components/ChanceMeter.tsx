import { useTranslation } from 'react-i18next'
import type { ChanceResult } from '../engine'
import { fmt, fmtSci, loc, useLang } from '../lib/format'
import { href } from '../lib/router'

const pct = (x: number, lang: 'ms' | 'en' | 'ar') => fmt(x * 100, lang, 2)

export function ChanceMeter({ chance }: { chance: ChanceResult }) {
  const { t } = useTranslation()
  const lang = useLang()
  switch (chance.type) {
    case 'divisible':
      return (
        <div className="space-y-2 text-sm">
          <Meter share={chance.probability} />
          <p>{t('chance.divisible', { by: chance.by, p: pct(chance.probability, lang) })}</p>
          {chance.probabilityAny !== undefined && (
            <p>{t('chance.attempts', { k: chance.attempts, p: pct(chance.probabilityAny, lang) })}</p>
          )}
        </div>
      )
    case 'pair_balance':
      return (
        <div className="space-y-2 text-sm">
          <Meter share={chance.share} />
          <p>{t('chance.pair', { total: chance.total, balanced: chance.balanced, share: pct(chance.share, lang) })}</p>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs sm:grid-cols-3" dir="rtl">
            {chance.pairs.map((p) => (
              <li key={p.a + p.b} lang="ar" className={`font-arabic ${p.countA === p.countB ? 'text-teal' : 'text-muted'}`}>
                {p.a} {p.countA} · {p.b} {p.countB}
              </li>
            ))}
          </ul>
        </div>
      )
    case 'recipe_spread':
      return <p className="text-sm">{t('chance.spread', { n: new Set(chance.values).size, values: chance.values.map((v) => fmt(v, lang)).join(', ') })}</p>
    case 'sensitivity_g':
      return (
        <div className="text-sm">
          <p>{t('chance.sensitivity')}</p>
          <ul className="mt-2 space-y-1">
            {chance.cases.map((c) => (
              <li key={c.label} className="flex flex-wrap justify-between gap-2">
                <span>{c.label}</span>
                <span className="font-mono" dir="ltr">
                  {fmtSci(c.value)} ({c.relChange > 0 ? '+' : ''}
                  {fmt(c.relChange * 100, lang, 1)}%)
                </span>
              </li>
            ))}
          </ul>
        </div>
      )
    case 'distance_hits':
      return (
        <div className="space-y-2 text-sm">
          <p>{t('chance.distance_hits', { value: fmt(chance.value, lang), count: fmt(chance.count, lang), scope: chance.scope === 'all' ? t('scan.inQuran') : t('scan.inSurah', { s: chance.scope }), tokens: fmt(chance.tokens, lang), mean: fmt(chance.neighbourMean, lang, 1) })}</p>
          <a href={href('scan', { m: 'hunt', n: String(chance.value), s: String(chance.scope) })} className="text-teal underline">
            {t('chance.openScanner')}
          </a>
        </div>
      )
    case 'ratio_hits':
      return (
        <div className="space-y-2 text-sm">
          <Meter share={chance.randomShare} />
          <p>{t('chance.ratio_hits', { count: chance.hits.length, total: fmt(chance.total, lang), target: chance.target, tol: fmt(chance.relTolerance * 100, lang, 2), p: fmt(chance.randomShare * 100, lang, 1) })}</p>
          <p className="font-mono text-xs text-muted" dir="ltr">
            {chance.hits.slice(0, 8).map((h) => `${h.a}/${h.b} = ${h.ratio.toFixed(4)}`).join(' · ')}
          </p>
          <a href={href('scan', { m: 'ratio', x: String(chance.target), tol: String(Number((chance.relTolerance * 100).toPrecision(6))), set: chance.set })} className="text-teal underline">
            {t('chance.openScanner')}
          </a>
        </div>
      )
    case 'none':
      return (
        <p className="text-sm text-muted">
          {t('chance.none')}
          {chance.reason.ms && `: ${loc(chance.reason, lang)}`}
        </p>
      )
  }
}

function Meter({ share }: { share: number }) {
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
      <div className="h-full rounded-full bg-gradient-to-r from-gold to-teal" style={{ width: `${Math.max(1.5, share * 100)}%` }} />
    </div>
  )
}
