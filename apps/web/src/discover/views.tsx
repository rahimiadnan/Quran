import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardTitle } from '../components/ui'
import type { Corpus } from '../engine'
import { CONTROL_PAIRS } from '../lib/data'
import { fmt, loc, useLang, type Lang } from '../lib/format'
import { muqattaat, PAIR_RECIPES, randomPairBaseline, rhyme, RING_MIN_VERSES, RING_TRIALS, ringAll, scanPairs, surahSimilarity } from './analysis'

const pct = (x: number, lang: Lang, digits = 1) => `${fmt(x * 100, lang, digits)}%`

function Stat({ label, value, sub, testId }: { label: string; value: string; sub?: string; testId?: string }) {
  return (
    <div className="rounded-xl bg-white/5 p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="text-2xl font-extrabold text-gold" data-testid={testId}>
        {value}
      </p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </div>
  )
}

function Verdict({ children }: { children: string }) {
  return <p className="mt-4 rounded-xl border-s-4 border-teal bg-teal/10 p-3 text-sm">{children}</p>
}

function Bar({ value, max, cls = 'bg-teal' }: { value: number; max: number; cls?: string }) {
  return (
    <span aria-hidden="true" className="block h-2 rounded-full bg-white/10">
      <span className={`block h-2 rounded-full ${cls}`} style={{ width: `${Math.min(100, (100 * value) / max)}%` }} />
    </span>
  )
}

export function PairsView({ corpus }: { corpus: Corpus }) {
  const { t } = useTranslation()
  const lang = useLang()
  const scan = useMemo(() => scanPairs(corpus, CONTROL_PAIRS), [corpus])
  const base = randomPairBaseline(corpus)
  const n = scan.rows.length
  return (
    <Card>
      <CardTitle>{t('discover.pairs.title')}</CardTitle>
      <p className="mb-4 text-sm text-muted">{t('discover.pairs.lead', { recipes: PAIR_RECIPES.length, min: base.min })}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat
          label={t('discover.pairs.equalDefault')}
          value={`${scan.equalDefault} / ${n}`}
          sub={t('discover.pairs.vsRandom', { p: pct(base.equalDefault, lang) })}
          testId="pairs-equal-default"
        />
        <Stat
          label={t('discover.pairs.equalSome', { recipes: PAIR_RECIPES.length })}
          value={`${scan.equalSome} / ${n}`}
          sub={t('discover.pairs.vsRandom', { p: pct(base.equalSome, lang) })}
        />
      </div>
      <Verdict>{t('discover.pairs.verdict', { a: pct(scan.equalDefault / n, lang, 0), b: pct(scan.equalSome / n, lang, 0), c: pct(base.equalSome, lang, 0) })}</Verdict>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="py-1 text-start font-normal">{t('discover.pairs.pair')}</th>
              <th className="py-1 text-start font-normal">{t('discover.pairs.defaultCounts')}</th>
              <th className="py-1 text-start font-normal">{t('discover.pairs.recipesEqual', { recipes: PAIR_RECIPES.length })}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {scan.rows.map((r) => (
              <tr key={`${r.pair.a}-${r.pair.b}`}>
                <td className="py-1.5 pe-3">
                  {loc(r.pair.label, lang)}{' '}
                  <span lang="ar" dir="rtl" className="font-arabic text-base text-muted">
                    {r.pair.a} · {r.pair.b}
                  </span>
                </td>
                <td className="py-1.5 pe-3 font-mono" dir="ltr">
                  {r.counts[0][0]} / {r.counts[0][1]}
                </td>
                <td className={`py-1.5 font-semibold ${r.equalIn ? 'text-gold' : 'text-muted'}`}>{r.equalIn}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

export function RhymeView({ corpus, surah, onSurah }: { corpus: Corpus; surah: number; onSurah: (s: number) => void }) {
  const { t } = useTranslation()
  const lang = useLang()
  const r = rhyme(corpus)
  const sel = r.surahs.find((s) => s.surah === surah) ?? r.surahs[0]
  const top = r.verseFinal.slice(0, 8)
  return (
    <Card>
      <CardTitle>{t('discover.rhyme.title')}</CardTitle>
      <p className="mb-4 text-sm text-muted">{t('discover.rhyme.lead')}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat label={t('discover.rhyme.sameNext')} value={pct(r.sameNext, lang)} sub={t('discover.rhyme.shuffled', { p: pct(r.sameNextShuffled, lang) })} testId="rhyme-same" />
        <Stat label={t('discover.rhyme.topLetter', { l: top[0].letter })} value={pct(top[0].share, lang)} sub={t('discover.rhyme.wordFinal', { p: pct(r.wordFinal.get(top[0].letter) ?? 0, lang) })} />
      </div>
      <Verdict>{t('discover.rhyme.verdict')}</Verdict>
      <h3 className="mt-5 mb-2 text-sm font-semibold">{t('discover.rhyme.distribution')}</h3>
      <ul className="space-y-1.5 text-sm">
        {top.map((x) => (
          <li key={x.letter} className="grid grid-cols-[2rem_1fr_4rem] items-center gap-2">
            <span lang="ar" className="font-arabic text-xl">
              {x.letter}
            </span>
            <span className="space-y-0.5">
              <Bar value={x.share} max={top[0].share} />
              <Bar value={r.wordFinal.get(x.letter) ?? 0} max={top[0].share} cls="bg-white/40" />
            </span>
            <span className="text-end font-mono text-xs" dir="ltr">
              {pct(x.share, lang, 0)} / {pct(r.wordFinal.get(x.letter) ?? 0, lang, 0)}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-1 text-xs text-muted">{t('discover.rhyme.legend')}</p>
      <h3 className="mt-5 mb-2 text-sm font-semibold">{t('discover.rhyme.strip')}</h3>
      <div className="grid grid-cols-10 gap-0.5 sm:grid-cols-[repeat(19,minmax(0,1fr))]" data-testid="rhyme-strip">
        {r.surahs.map((s) => (
          <button
            key={s.surah}
            type="button"
            aria-pressed={s.surah === sel.surah}
            aria-label={t('discover.rhyme.cell', { s: s.surah, l: s.top, p: pct(s.share, lang, 0) })}
            title={t('discover.rhyme.cell', { s: s.surah, l: s.top, p: pct(s.share, lang, 0) })}
            onClick={() => onSurah(s.surah)}
            className="h-6 rounded-sm border border-white/10 aria-pressed:outline aria-pressed:outline-2 aria-pressed:outline-gold"
            style={{ background: `color-mix(in srgb, var(--color-teal) ${Math.round(s.share * 100)}%, transparent)` }}
          />
        ))}
      </div>
      <p className="mt-1 text-xs text-muted">{t('discover.rhyme.stripLegend')}</p>
      <p className="mt-3 text-sm">
        {t('discover.rhyme.selected', { s: sel.surah, n: sel.endings.length, l: sel.top, p: pct(sel.share, lang, 0) })}
      </p>
      <p lang="ar" dir="rtl" className="mt-1 break-words font-arabic text-lg leading-loose tracking-widest">
        {sel.endings.join(' ')}
      </p>
    </Card>
  )
}

export function RingView({ corpus, surah, onSurah }: { corpus: Corpus; surah: number; onSurah: (s: number) => void }) {
  const { t } = useTranslation()
  const lang = useLang()
  const all = ringAll(corpus)
  const row = all.rows.find((r) => r.surah === surah) ?? all.rows[0]
  const expected = all.rows.length * 0.05
  const max = Math.max(row.hi, row.observed) * 1.15 || 1
  return (
    <Card>
      <CardTitle>{t('discover.ring.title')}</CardTitle>
      <p className="mb-4 text-sm text-muted">{t('discover.ring.lead', { trials: RING_TRIALS })}</p>
      <label className="mb-4 flex items-center gap-2 text-sm">
        {t('discover.surah')}
        <select
          value={row.surah}
          data-testid="ring-surah"
          onChange={(e) => onSurah(Number(e.target.value))}
          className="rounded-lg border border-white/15 bg-navy-2 px-2 py-1.5 text-parchment"
        >
          {all.rows.map((r) => (
            <option key={r.surah} value={r.surah}>
              {r.surah} ({r.verses})
            </option>
          ))}
        </select>
      </label>
      <figure>
        <svg viewBox="0 0 100 14" className="h-12 w-full" role="img" aria-label={t('discover.ring.aria', { o: fmt(row.observed, lang, 3), lo: fmt(row.lo, lang, 3), hi: fmt(row.hi, lang, 3) })}>
          <rect x={0} y={5} width={100} height={4} rx={2} fill="rgb(255 255 255 / 0.08)" />
          <rect x={(100 * row.lo) / max} y={4} width={(100 * (row.hi - row.lo)) / max} height={6} rx={2} fill="rgb(255 255 255 / 0.3)" />
          <circle cx={(100 * row.observed) / max} cy={7} r={2.6} fill={row.p <= 0.05 ? 'var(--color-gold)' : 'var(--color-teal)'} />
        </svg>
        <figcaption className="text-xs text-muted">{t('discover.ring.legend')}</figcaption>
      </figure>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Stat label={t('discover.ring.observed')} value={fmt(row.observed, lang, 3)} testId="ring-observed" />
        <Stat label={t('discover.ring.range')} value={`${fmt(row.lo, lang, 3)}–${fmt(row.hi, lang, 3)}`} />
        <Stat label={t('discover.ring.p')} value={fmt(row.p, lang, 3)} />
      </div>
      <Verdict>{t('discover.ring.summary', { above: all.above, total: all.rows.length, expected: fmt(expected, lang, 0), min: RING_MIN_VERSES })}</Verdict>
      {all.above > 0 && (
        <p className="mt-2 text-sm text-muted">
          {t('discover.ring.list')}{' '}
          {all.rows
            .filter((r) => r.p <= 0.05)
            .map((r) => (
              <button key={r.surah} type="button" onClick={() => onSurah(r.surah)} className="me-2 font-semibold text-gold underline">
                {r.surah}
              </button>
            ))}
        </p>
      )}
    </Card>
  )
}

export function AdjacentView({ corpus }: { corpus: Corpus }) {
  const { t } = useTranslation()
  const lang = useLang()
  const s = surahSimilarity(corpus)
  const max = s.byDistance[0].mean
  return (
    <Card>
      <CardTitle>{t('discover.adjacent.title')}</CardTitle>
      <p className="mb-4 text-sm text-muted">{t('discover.adjacent.lead')}</p>
      <ul className="space-y-1.5 text-sm" data-testid="adjacent-distance">
        {[...s.byDistance, { d: 0, mean: s.allPairs }].map((x) => (
          <li key={x.d} className="grid grid-cols-[7rem_1fr_3.5rem] items-center gap-2">
            <span className="text-xs">{x.d ? t('discover.adjacent.distance', { d: x.d }) : t('discover.adjacent.allPairs')}</span>
            <Bar value={x.mean} max={max} cls={x.d === 1 ? 'bg-gold' : 'bg-teal'} />
            <span className="text-end font-mono text-xs" dir="ltr">
              {fmt(x.mean, lang, 3)}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Stat label={t('discover.adjacent.percentile')} value={pct(s.meanPercentile, lang, 0)} sub={t('discover.adjacent.expected')} />
        <Stat label={t('discover.adjacent.percentileSized')} value={pct(s.meanPercentileSized, lang, 0)} sub={t('discover.adjacent.expected')} testId="adjacent-sized" />
      </div>
      <Verdict>{t('discover.adjacent.verdict', { a: pct(s.meanPercentile, lang, 0), b: pct(s.meanPercentileSized, lang, 0) })}</Verdict>
    </Card>
  )
}

export function LettersView({ corpus }: { corpus: Corpus }) {
  const { t } = useTranslation()
  const lang = useLang()
  const m = muqattaat(corpus)
  return (
    <Card>
      <CardTitle>{t('discover.letters.title')}</CardTitle>
      <p className="mb-4 text-sm text-muted">{t('discover.letters.lead')}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat label={t('discover.letters.above')} value={`${m.aboveAverage} / ${m.cases}`} sub={t('discover.letters.aboveExpected')} testId="letters-above" />
        <Stat label={t('discover.letters.medianRank')} value={`${m.medianRank} / ${m.surahCount}`} sub={t('discover.letters.rankExpected', { r: Math.round(m.surahCount / 2) })} />
      </div>
      <Verdict>{t('discover.letters.verdict')}</Verdict>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm" data-testid="letters-table">
          <thead className="text-xs text-muted">
            <tr>
              <th className="py-1 text-start font-normal">{t('discover.surah')}</th>
              <th className="py-1 text-start font-normal">{t('discover.letters.initials')}</th>
              <th className="py-1 text-start font-normal">{t('discover.letters.perLetter')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {m.rows.map((r) => (
              <tr key={r.surah}>
                <td className="py-1.5 pe-3 font-mono">{r.surah}</td>
                <td lang="ar" dir="rtl" className="py-1.5 pe-3 text-start font-arabic text-lg">
                  {r.letters}
                </td>
                <td className="py-1.5">
                  <span className="flex flex-wrap gap-1.5">
                    {r.stats.map((s) => (
                      <span key={s.letter} className={`rounded-full px-2 py-0.5 text-xs ${s.rank <= 10 ? 'bg-gold/20 text-gold' : s.ratio > 1 ? 'bg-teal/15' : 'bg-white/5 text-muted'}`}>
                        <span lang="ar" className="font-arabic text-sm">
                          {s.letter}
                        </span>{' '}
                        ×{fmt(s.ratio, lang, 2)} · #{s.rank}
                      </span>
                    ))}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">{t('discover.letters.legend')}</p>
    </Card>
  )
}
