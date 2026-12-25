import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardTitle, ErrorNote, Loading, PageHeader } from '../components/ui'
import type { Localized } from '../engine'
import { fetchData, useLoad } from '../lib/data'
import { fmt, loc, useLang } from '../lib/format'

type L3 = Localized & { ar?: string }
interface Band {
  observed: number
  mean: number
  low: number
  high: number
}
interface Teaser {
  spreads: { pages: [number, number]; label: L3; twf: L3 }[]
  highlights: { lemma: string; label: L3 }[]
  baseline: { trials: number }
  points: number
  stats: { tol: number; vertical: Band; facing: Band }[]
  // page, line, x, width, ref, part, form, lemma
  words: [number, number, number, number, string, number, string, string | null][]
  otherLines: [number, number, string][]
}

const loadTeaser = () => fetchData<Teaser>('tawafuq_teaser')
const LINES = 15
const key = (s: string | null) => (s ?? '').normalize('NFD')

interface Mark {
  side: 0 | 1
  line: number
  x: number
}

function Spread({ data, pages, lemma, tol }: { data: Teaser; pages: [number, number]; lemma: string; tol: number }) {
  const { t } = useTranslation()
  const target = key(lemma)
  const words = data.words.filter((w) => w[0] === pages[0] || w[0] === pages[1])
  const marks: Mark[] = words
    .filter((w) => w[5] === 1 && key(w[7]) === target)
    .map((w) => ({ side: w[0] === pages[0] ? 0 : 1, line: w[1], x: w[2] }))
  // Coordinates: the right page (odd, side 0) spans 100–200, the left page spans 0–100; x is measured from each page's right edge.
  const X = (m: Mark) => (m.side === 0 ? 200 : 100) - m.x * 100
  const Y = (line: number) => (line - 0.5) * (100 / LINES)
  const links: [Mark, Mark][] = []
  marks.forEach((a, i) =>
    marks.slice(i + 1).forEach((b) => {
      if (a.side === b.side && a.line !== b.line && Math.abs(a.x - b.x) < tol) links.push([a, b])
      if (a.side !== b.side && a.line === b.line && Math.abs(1 - a.x - b.x) < tol) links.push([a, b])
    }),
  )
  return (
    <div>
      <p className="mb-2 text-sm text-muted">{t('tawafuq.lines', { n: links.length })}</p>
      <div className="overflow-x-auto">
        <div className="relative min-w-[40rem]" dir="ltr">
          <div className="grid grid-cols-2 gap-1">
            {[pages[1], pages[0]].map((p) => (
              <div key={p} className="relative rounded-lg border border-gold/30 bg-parchment/[0.06]" style={{ aspectRatio: '0.62' }}>
                <span className="absolute -top-5 start-1/2 -translate-x-1/2 text-[10px] text-muted">{p}</span>
                {data.otherLines
                  .filter((l) => l[0] === p)
                  .map((l) => (
                    <div key={l[1]} className="absolute inset-x-2 rounded bg-gold/15 text-center text-[9px] text-gold" style={{ top: `${((l[1] - 1) * 100) / LINES}%`, height: `${100 / LINES}%` }}>
                      {l[2]}
                    </div>
                  ))}
                {words
                  .filter((w) => w[0] === p)
                  .map((w) => (
                    <span
                      key={`${w[4]}-${w[5]}`}
                      lang="ar"
                      title={w[4]}
                      className={`absolute -translate-y-1/2 truncate text-center font-arabic text-[9px] leading-none ${key(w[7]) === target && w[5] === 1 ? 'z-10 rounded bg-gold px-0.5 text-navy' : 'text-parchment/70'}`}
                      style={{ right: `${(w[2] - w[3] / 2) * 100}%`, width: `${w[3] * 100}%`, top: `${((w[1] - 0.5) * 100) / LINES}%` }}
                    >
                      {w[6]}
                    </span>
                  ))}
              </div>
            ))}
          </div>
          <svg viewBox="0 0 200 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            {links.map(([a, b], i) => (
              <line key={i} x1={X(a)} y1={Y(a.line)} x2={X(b)} y2={Y(b.line)} stroke="var(--color-teal)" strokeWidth={0.5} vectorEffect="non-scaling-stroke" strokeOpacity={0.9} />
            ))}
          </svg>
        </div>
      </div>
    </div>
  )
}

function StatsTable({ data }: { data: Teaser }) {
  const { t } = useTranslation()
  const lang = useLang()
  const p = (x: number) => `${fmt(x * 100, lang, 1)}%`
  return (
    <Card>
      <CardTitle>{t('tawafuq.statsTitle')}</CardTitle>
      <p className="mb-3 text-sm text-muted">{t('tawafuq.statsLead', { n: fmt(data.points, lang), trials: data.baseline.trials })}</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm" data-testid="tawafuq-stats">
          <thead className="text-xs text-muted">
            <tr>
              <th scope="col" className="py-1 text-start font-normal">{t('tawafuq.kind')}</th>
              <th scope="col" className="py-1 text-start font-normal">
                <span aria-hidden="true">±</span>
                <span className="sr-only">{t('tawafuq.tol')}</span>
              </th>
              <th scope="col" className="py-1 text-start font-normal">{t('tawafuq.observed')}</th>
              <th scope="col" className="py-1 text-start font-normal">{t('tawafuq.random')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {data.stats.flatMap((s) =>
              (['vertical', 'facing'] as const).map((k) => (
                <tr key={`${k}-${s.tol}`}>
                  <th scope="row" className="py-1.5 pe-2 text-start font-normal">{t(`tawafuq.${k}`)}</th>
                  <td className="py-1.5 pe-2 font-mono" dir="ltr">
                    {p(s.tol)}
                  </td>
                  <td className="py-1.5 pe-2 font-mono text-gold" dir="ltr">
                    {p(s[k].observed)}
                  </td>
                  <td className="py-1.5 font-mono text-muted" dir="ltr">
                    {p(s[k].mean)} [{p(s[k].low)}, {p(s[k].high)}]
                  </td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 rounded-xl border border-teal/40 bg-teal/10 p-3 text-sm">{t('tawafuq.verdict')}</p>
    </Card>
  )
}

export function Tawafuq() {
  const { t } = useTranslation()
  const lang = useLang()
  const data = useLoad(loadTeaser, 'tawafuq')
  const [spread, setSpread] = useState(0)
  const [hl, setHl] = useState(0)
  const [tolPct, setTolPct] = useState(2)
  const ready = data.status === 'ready' ? data.data : null
  const current = useMemo(() => ready?.spreads[spread], [ready, spread])
  return (
    <div>
      <PageHeader title={t('tawafuq.title')} lead={t('tawafuq.lead')} />
      {data.status === 'loading' && <Loading />}
      {data.status === 'error' && <ErrorNote error={data.error} />}
      {ready && current && (
        <div className="space-y-5">
          <Card>
            <div className="mb-4 flex flex-wrap gap-2">
              {ready.spreads.map((s, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={spread === i}
                  onClick={() => setSpread(i)}
                  className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold aria-pressed:border-teal aria-pressed:bg-teal aria-pressed:text-navy"
                >
                  {loc(s.label, lang)} · {t('tawafuq.spread', { a: s.pages[0], b: s.pages[1] })}
                </button>
              ))}
            </div>
            <div className="mb-4 flex flex-wrap items-center gap-4 text-sm">
              <span className="flex items-center gap-2">
                {t('tawafuq.highlight')}:
                {ready.highlights.map((h, i) => (
                  <button
                    key={h.lemma}
                    type="button"
                    aria-pressed={hl === i}
                    onClick={() => setHl(i)}
                    className="rounded-full border border-white/15 px-3 py-1 text-xs aria-pressed:border-gold aria-pressed:bg-gold aria-pressed:text-navy"
                  >
                    {loc(h.label, lang)}
                  </button>
                ))}
              </span>
              <label className="flex flex-1 items-center gap-2">
                <span className="whitespace-nowrap">{t('tawafuq.tolerance', { t: tolPct })}</span>
                <input type="range" min={1} max={6} value={tolPct} onChange={(e) => setTolPct(Number(e.target.value))} className="w-full accent-teal" />
              </label>
            </div>
            <p className="mb-6 text-xs text-muted">{loc(current.twf, lang)}</p>
            <Spread data={ready} pages={current.pages} lemma={ready.highlights[hl].lemma} tol={tolPct / 100} />
            <p className="mt-3 text-xs text-gold">{t('tawafuq.caption')}</p>
          </Card>
          <StatsTable data={ready} />
        </div>
      )}
    </div>
  )
}
