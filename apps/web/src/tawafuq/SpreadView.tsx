import { useTranslation } from 'react-i18next'
import { loc, useLang } from '../lib/format'
import { ALIGN, alignedPairs, NEEDLE_DEPTH, spreadStart, type AlignType } from './align'
import { occurrences, type LayoutIndex, type MapData, type PageWord } from './data'

const LINES = 15
const LINE_COLOR: Record<AlignType, string> = {
  vertical: 'var(--color-teal)',
  facing: 'var(--color-gold)',
  backToBack: 'var(--color-rose)',
  needle: '#9B8CFF',
}

export function SpreadView({
  index,
  map,
  lemma,
  page,
  tol,
  types,
  onPage,
  onToggleType,
}: {
  index: LayoutIndex
  map: MapData
  lemma: string
  page: number
  tol: number
  types: AlignType[]
  onPage: (p: number) => void
  onToggleType: (t: AlignType) => void
}) {
  const { t } = useTranslation()
  const lang = useLang()
  const first = spreadStart(page)
  const pages: [number, number] = [first, Math.min(first + 1, index.pages)]
  const inSpread = occurrences(index, lemma, pages)
  const nearby = occurrences(
    index,
    lemma,
    Array.from({ length: 2 * NEEDLE_DEPTH + 2 }, (_, i) => first - NEEDLE_DEPTH + i).filter((p) => p >= 1 && p <= index.pages && !pages.includes(p)),
  )
  const links = alignedPairs(inSpread, tol, types.filter((ty) => ty === 'vertical' || ty === 'facing'))
  const crossTypes = types.filter((ty) => ty === 'backToBack' || ty === 'needle')
  const ringed = new Map<PageWord, number[]>()
  for (const a of inSpread) {
    const partners = nearby.filter((b) => crossTypes.some((ty) => ALIGN[ty](a, b, tol))).map((b) => b.page)
    if (partners.length) ringed.set(a, [...new Set(partners)])
  }
  // Right page (odd) spans 100–200, left page 0–100; x is measured from each page's right edge.
  const X = (w: PageWord) => (w.page === pages[0] ? 200 : 100) - w.x * 100
  const Y = (line: number) => (line - 0.5) * (100 / LINES)
  const nav = (p: number) => onPage(Math.max(1, Math.min(index.pages, p)))

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <button type="button" onClick={() => nav(first - 2)} className="rounded-full border border-white/15 px-3 py-1 hover:border-teal">
          ‹ {t('tawafuq.prev')}
        </button>
        <label className="flex items-center gap-2">
          {t('tawafuq.page')}
          <input
            type="number"
            min={1}
            max={index.pages}
            value={page}
            data-testid="map-page"
            onChange={(e) => nav(Number(e.target.value))}
            className="w-20 rounded-lg border border-white/15 bg-navy-2 px-2 py-1"
          />
        </label>
        <button type="button" onClick={() => nav(first + 2)} className="rounded-full border border-white/15 px-3 py-1 hover:border-teal">
          {t('tawafuq.next')} ›
        </button>
        <span className="text-muted" data-testid="map-spread">
          {t('tawafuq.spread', { a: pages[0], b: pages[1] })}
        </span>
      </div>
      <div className="mb-3 flex flex-wrap gap-2 text-xs">
        {map.types.map((ty) => (
          <button
            key={ty}
            type="button"
            aria-pressed={types.includes(ty)}
            onClick={() => onToggleType(ty)}
            className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 aria-pressed:border-white/60"
          >
            <span aria-hidden="true" className="inline-block h-0.5 w-4" style={{ background: LINE_COLOR[ty] }} />
            {t(`tawafuq.types.${ty}`, { n: NEEDLE_DEPTH })}
          </button>
        ))}
      </div>
      <p className="mb-6 text-sm text-muted">
        {t('tawafuq.lines', { n: links.length + ringed.size })} · {t('tawafuq.leafNote')}
      </p>
      <div className="overflow-x-auto">
        <div className="relative min-w-[40rem]" dir="ltr">
          <div className="grid grid-cols-2 gap-1">
            {[pages[1], pages[0]].map((p) => (
              <div key={p} className="relative rounded-lg border border-gold/30 bg-parchment/[0.06]" style={{ aspectRatio: '0.62' }}>
                <span className="absolute -top-5 start-1/2 -translate-x-1/2 text-[10px] text-muted">{p}</span>
                {(index.otherLines.get(p) ?? []).map(([line, type]) => (
                  <div key={line} className="absolute inset-x-2 rounded bg-gold/15 text-center text-[9px] text-gold" style={{ top: `${((line - 1) * 100) / LINES}%`, height: `${100 / LINES}%` }}>
                    {type}
                  </div>
                ))}
                {(index.words.get(p) ?? []).map((w) => {
                  const hit = w.part === 1 && w.lemma === lemma.normalize('NFD')
                  const ring = ringed.get(w)
                  return (
                    <span
                      key={`${w.ref}-${w.part}`}
                      lang="ar"
                      title={ring ? `${w.ref} ↔ ${ring.join(', ')}` : w.ref}
                      className={`absolute -translate-y-1/2 truncate text-center font-arabic text-[9px] leading-none ${hit ? 'z-10 rounded bg-gold px-0.5 text-navy' : 'text-parchment/70'} ${ring ? 'outline-dashed outline-2 outline-offset-2 outline-rose' : ''}`}
                      style={{ right: `${(w.x - w.width / 2) * 100}%`, width: `${w.width * 100}%`, top: `${((w.line - 0.5) * 100) / LINES}%` }}
                    >
                      {w.form}
                    </span>
                  )
                })}
              </div>
            ))}
          </div>
          <svg viewBox="0 0 200 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            {links.map(({ a, b, type }, i) => (
              <line key={i} x1={X(a)} y1={Y(a.line)} x2={X(b)} y2={Y(b.line)} stroke={LINE_COLOR[type]} strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
            ))}
          </svg>
        </div>
      </div>
      <p className="mt-3 text-xs text-gold">{t('tawafuq.caption')}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted">{t('tawafuq.presets')}:</span>
        {map.presets.map((s) => (
          <button key={s.pages[0]} type="button" onClick={() => onPage(s.pages[0])} className="rounded-full border border-white/15 px-3 py-1 hover:border-teal" title={loc(s.twf, lang)}>
            {loc(s.label, lang)} · {t('tawafuq.spread', { a: s.pages[0], b: s.pages[1] })}
          </button>
        ))}
      </div>
    </div>
  )
}
