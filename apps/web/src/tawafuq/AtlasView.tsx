import { useTranslation } from 'react-i18next'
import { fmt, useLang } from '../lib/format'
import type { MapWord } from './data'

/** 604 cells, one per page; colour = occurrences with an aligned partner. */
export function AtlasView({ word, tolPct, onOpen }: { word: MapWord; tolPct: number; onOpen: (page: number) => void }) {
  const { t } = useTranslation()
  const lang = useLang()
  const max = Math.max(1, ...word.density.map((d) => d[1]))
  return (
    <div>
      <p className="mb-3 text-sm text-muted">{t('tawafuq.atlasLegend', { t: tolPct })}</p>
      <div dir="rtl" className="grid grid-cols-10 gap-[3px] sm:grid-cols-20" data-testid="atlas">
        {word.density.map(([n, aligned], i) => {
          const page = i + 1
          const level = aligned / max
          const bg = n === 0 ? 'rgb(255 255 255 / 0.04)' : aligned === 0 ? 'rgb(46 196 182 / 0.18)' : `rgb(232 176 75 / ${0.25 + 0.75 * level})`
          return (
            <button
              key={page}
              type="button"
              onClick={() => onOpen(page)}
              aria-label={t('tawafuq.atlasCell', { p: page, n: fmt(n, lang), a: fmt(aligned, lang) })}
              title={t('tawafuq.atlasCell', { p: page, n: fmt(n, lang), a: fmt(aligned, lang) })}
              data-page={page}
              className="aspect-[0.62] min-h-3 rounded-[2px] transition hover:outline hover:outline-1 hover:outline-parchment focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold"
              style={{ background: bg }}
            />
          )
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted">
        <span className="flex items-center gap-1">
          <span className="inline-block size-3 rounded-sm" style={{ background: 'rgb(255 255 255 / 0.04)' }} /> 0
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block size-3 rounded-sm" style={{ background: 'rgb(46 196 182 / 0.18)' }} /> {t('tawafuq.count', { n: '≥1' })}
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-12 rounded-sm" style={{ background: 'linear-gradient(90deg, rgb(232 176 75 / 0.25), rgb(232 176 75 / 1))' }} /> 1 – {fmt(max, lang)}
        </span>
      </div>
    </div>
  )
}
