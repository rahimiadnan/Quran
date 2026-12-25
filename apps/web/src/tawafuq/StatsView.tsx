import { useTranslation } from 'react-i18next'
import { Card, CardTitle } from '../components/ui'
import { fmt, loc, useLang } from '../lib/format'
import { NEEDLE_DEPTH, TYPES } from './align'
import type { Band, MapData } from './data'

type Status = 'above' | 'below' | 'within'
const statusOf = (b: Band): Status => (b.observed > b.high ? 'above' : b.observed < b.low ? 'below' : 'within')
const STATUS_CLS: Record<Status, string> = { above: 'bg-gold/30 text-gold', below: 'bg-sky-300/20 text-sky-200', within: 'bg-white/5 text-muted' }

export function StatsView({ map, wordIndex, tolIndex, onWord }: { map: MapData; wordIndex: number; tolIndex: number; onWord: (i: number) => void }) {
  const { t } = useTranslation()
  const lang = useLang()
  const pct = (x: number) => `${fmt(x * 100, lang, 1)}%`
  const tol = map.tolerances[tolIndex]
  const word = map.words[wordIndex]
  const all = map.words.flatMap((w) => map.tolerances.flatMap((tl) => TYPES.map((ty) => statusOf(w.stats[tl][ty]))))
  const above = all.filter((s) => s === 'above').length
  const below = all.filter((s) => s === 'below').length
  const typeLabel = (ty: string) => t(`tawafuq.types.${ty}`, { n: NEEDLE_DEPTH })
  return (
    <div className="space-y-5">
      <Card>
        <CardTitle>
          {t('tawafuq.statsTitle')} — {loc(word.label, lang)}
        </CardTitle>
        <p className="mb-3 text-sm text-muted">{t('tawafuq.statsLead', { trials: map.trials })}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm" data-testid="tawafuq-stats">
            <thead className="text-xs text-muted">
              <tr>
                <th scope="col" className="py-1 text-start font-normal">
                  {t('tawafuq.kind')}
                </th>
                <th scope="col" className="py-1 text-start font-normal">
                  {t('tawafuq.observed')}
                </th>
                <th scope="col" className="py-1 text-start font-normal">
                  {t('tawafuq.random')}
                </th>
                <th scope="col" className="py-1 text-start font-normal">
                  <span className="sr-only">{t('claim.verdict')}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {TYPES.map((ty) => {
                const b = word.stats[tol][ty]
                const s = statusOf(b)
                return (
                  <tr key={ty}>
                    <th scope="row" className="py-1.5 pe-2 text-start font-normal">
                      {typeLabel(ty)}
                    </th>
                    <td className="py-1.5 pe-2 font-mono text-gold" dir="ltr">
                      {pct(b.observed)}
                    </td>
                    <td className="py-1.5 pe-2 font-mono text-muted" dir="ltr">
                      {pct(b.mean)} [{pct(b.low)}, {pct(b.high)}]
                    </td>
                    <td className="py-1.5">
                      <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS_CLS[s]}`}>{t(`tawafuq.${s}`)}</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <p className="text-sm" data-testid="tawafuq-summary">
          {t('tawafuq.summary', { above, below, total: all.length, expected: Math.round(all.length * 0.05) })}
        </p>
        <p className="mt-2 text-sm text-muted">{t('tawafuq.control')}</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <caption className="mb-2 text-start text-muted">{t('tawafuq.tolerance', { t: Math.round(tol * 100) })}</caption>
            <thead className="text-muted">
              <tr>
                <th scope="col" className="py-1 text-start font-normal">
                  {t('tawafuq.word')}
                </th>
                {TYPES.map((ty) => (
                  <th key={ty} scope="col" className="px-1 py-1 text-start font-normal">
                    {typeLabel(ty)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {map.words.map((w, i) => (
                <tr key={w.lemma} className={i === wordIndex ? 'outline outline-1 outline-teal' : ''}>
                  <th scope="row" className="py-1 pe-2 text-start font-normal">
                    <button type="button" onClick={() => onWord(i)} className="underline-offset-2 hover:underline">
                      {loc(w.label, lang)} <span className="text-muted">({fmt(w.count, lang)})</span>
                    </button>
                  </th>
                  {TYPES.map((ty) => {
                    const b = w.stats[tol][ty]
                    const s = statusOf(b)
                    return (
                      <td key={ty} className="px-1 py-1">
                        <span className={`block rounded px-1.5 py-0.5 text-center font-mono ${STATUS_CLS[s]}`} title={t(`tawafuq.${s}`)} dir="ltr">
                          {pct(b.observed)}
                        </span>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
