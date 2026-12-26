import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardTitle, ErrorNote, Loading, PageHeader, Segmented, Toggle } from '../components/ui'
import {
  distanceTable,
  findToken,
  huntNeighbours,
  huntPairs,
  parseRef,
  ratioHits,
  refText,
  scanStream,
  wordDistance,
  type Corpus,
  type DistanceRecipe,
  type DistanceUnit,
  type Position,
  type RatioSet,
  type Scope,
  type WordRef,
} from '../engine'
import { useCorpus } from '../lib/data'
import { fmt, useLang } from '../lib/format'
import { replaceQuery, useRoute } from '../lib/router'

const MODES = ['distance', 'hunt', 'ratio'] as const
type Mode = (typeof MODES)[number]
const POSITIONS: Position[] = ['start', 'between', 'inclusive']
const UNITS: DistanceUnit[] = ['letters', 'words', 'verses']
const SETS: RatioSet[] = ['surah', 'ayahs', 'words']

type Query = Record<string, string>

/** Inputs that may be empty while the user types (otherwise the default would reappear). */
const KEEP_EMPTY = new Set(['n', 'x', 'tol'])

function useQuery(): [Query, (patch: Query) => void] {
  const route = useRoute()
  const q = Object.fromEntries(route.query.entries())
  return [q, (patch) => replaceQuery('scan', Object.fromEntries(Object.entries({ ...q, ...patch }).filter(([k, v]) => v !== '' || KEEP_EMPTY.has(k))))]
}

function recipeOf(q: Query): DistanceRecipe {
  return {
    position: (POSITIONS as string[]).includes(q.p) ? (q.p as Position) : 'start',
    small: q.sm === '1',
    spaces: q.sp === '1',
    basmala: q.bs === '1',
  }
}

function RecipeBox({ q, set, unit }: { q: Query; set: (p: Query) => void; unit: DistanceUnit }) {
  const { t } = useTranslation()
  const r = recipeOf(q)
  return (
    <div className="space-y-1">
      <Segmented label={t('scan.position')} value={r.position} options={POSITIONS.map((p) => ({ value: p, label: t(`scan.positions.${p}`) }))} onChange={(p) => set({ p })} />
      {unit === 'letters' && (
        <>
          <Toggle label={t('scan.small')} checked={r.small} onChange={(v) => set({ sm: v ? '1' : '' })} />
          <Toggle label={t('scan.spaces')} checked={r.spaces} onChange={(v) => set({ sp: v ? '1' : '' })} />
        </>
      )}
      <Toggle label={t('scan.basmala')} checked={r.basmala} onChange={(v) => set({ bs: v ? '1' : '' })} />
    </div>
  )
}

function WordPicker({ corpus, label, value, onChange, testid }: { corpus: Corpus; label: string; value: WordRef | null; onChange: (r: WordRef) => void; testid: string }) {
  const { t } = useTranslation()
  const [verse, setVerse] = useState(value ? `${value.surah}:${value.ayah}` : '')
  const m = /^(\d{1,3}):(\d{1,3})$/.exec(verse.trim())
  const ayah = m ? corpus.ayahs.find((a) => a.surah === Number(m[1]) && a.ayah === Number(m[2])) : undefined
  const tokens = ayah ? ayah.text.split(' ').slice(ayah.basmalaPrefixWords) : []
  return (
    <fieldset className="rounded-xl bg-navy-2/60 p-3">
      <legend className="px-1 text-sm font-semibold">{label}</legend>
      <label className="flex items-center gap-2 text-xs text-muted">
        {t('scan.verse')}
        <input
          value={verse}
          onChange={(e) => setVerse(e.target.value)}
          inputMode="numeric"
          placeholder="53:1"
          dir="ltr"
          data-testid={`${testid}-verse`}
          className="w-24 rounded-lg border border-white/15 bg-navy px-2 py-1 font-mono text-sm text-parchment"
        />
      </label>
      {!ayah && verse.trim() && <p className="mt-1 text-xs text-rose">{t('scan.badVerse')}</p>}
      {ayah && (
        <div dir="rtl" lang="ar" className="mt-2 flex flex-wrap gap-1" role="group" aria-label={t('scan.pickWord')}>
          {tokens.map((tok, i) => {
            const on = value?.surah === ayah.surah && value.ayah === ayah.ayah && value.word === i + 1
            return (
              <button
                key={i}
                type="button"
                aria-pressed={on}
                aria-label={`${ayah.surah}:${ayah.ayah}:${i + 1} ${tok}`}
                onClick={() => onChange({ surah: ayah.surah, ayah: ayah.ayah, word: i + 1 })}
                className="rounded-lg border border-white/10 px-1.5 font-arabic text-xl leading-relaxed hover:border-teal aria-pressed:border-gold aria-pressed:bg-gold/25 aria-pressed:text-gold"
              >
                {tok}
              </button>
            )
          })}
        </div>
      )}
      {value && (
        <p className="mt-1 font-mono text-xs text-muted" dir="ltr">
          {refText(value)}
        </p>
      )}
    </fieldset>
  )
}

const recipeLabel = (t: (k: string) => string, r: DistanceRecipe, unit: DistanceUnit) =>
  [t(`scan.positions.${r.position}`), unit === 'letters' && r.small && t('scan.smallShort'), unit === 'letters' && r.spaces && t('scan.spacesShort'), r.basmala && t('scan.basmalaShort')]
    .filter(Boolean)
    .join(' · ')

function tableOf(corpus: Corpus, aKey: string, bKey: string) {
  const x = parseRef(aKey)
  const y = parseRef(bKey)
  return x && y ? distanceTable(corpus, x, y) : null
}

/** Tokens from A to B (at most 400) for display. */
function spanOf(corpus: Corpus, aKey: string, bKey: string, basmala: boolean) {
  const x = parseRef(aKey)
  const y = parseRef(bKey)
  if (!x || !y) return null
  const s = scanStream(corpus, false, basmala)
  const p = findToken(s, x)
  const q = findToken(s, y)
  if (p < 0 || q < 0) return null
  const i = Math.min(p, q)
  const j = Math.max(p, q)
  return { tokens: s.tokens.slice(i, Math.min(j + 1, i + 400)), cut: j - i + 1 > 400 }
}

function DistanceView({ corpus, q, set }: { corpus: Corpus; q: Query; set: (p: Query) => void }) {
  const { t } = useTranslation()
  const lang = useLang()
  const aKey = q.a ?? '53:1:1'
  const bKey = q.b ?? '53:32:18'
  const a = parseRef(aKey)
  const b = parseRef(bKey)
  const r = recipeOf(q)
  const target = Number(q.t)
  const rows = useMemo(() => tableOf(corpus, aKey, bKey), [corpus, aKey, bKey])
  const values = UNITS.map((u) => ({ u, v: a && b ? wordDistance(corpus, a, b, u, r) : null }))
  const letterRows = rows?.filter((x) => x.unit === 'letters') ?? []
  const distinct = new Set(letterRows.map((x) => x.value))
  const matches = Number.isFinite(target) && target > 0 ? letterRows.filter((x) => x.value === target).length : null
  const basmala = q.bs === '1'
  const span = useMemo(() => spanOf(corpus, aKey, bKey, basmala), [corpus, aKey, bKey, basmala])
  const letters = values[0].v
  return (
    <div className="space-y-5">
      <Card>
        <CardTitle>{t('scan.pick')}</CardTitle>
        <div className="grid gap-3 md:grid-cols-2">
          <WordPicker corpus={corpus} label={t('scan.wordA')} value={a} onChange={(x) => set({ a: refText(x) })} testid="scan-a" />
          <WordPicker corpus={corpus} label={t('scan.wordB')} value={b} onChange={(x) => set({ b: refText(x) })} testid="scan-b" />
        </div>
        <p className="mt-2 text-xs text-muted">{t('scan.example')}</p>
      </Card>
      <div className="grid gap-5 md:grid-cols-[1fr_2fr]">
        <Card>
          <CardTitle>{t('scan.recipe')}</CardTitle>
          <RecipeBox q={q} set={set} unit="letters" />
        </Card>
        <Card>
          <CardTitle>{t('scan.result')}</CardTitle>
          {values[0].v === null ? (
            <p className="text-rose">{t('scan.badWord')}</p>
          ) : (
            <>
              <dl className="grid grid-cols-3 gap-3 text-center">
                {values.map(({ u, v }) => (
                  <div key={u} className="rounded-xl bg-white/5 p-3">
                    <dt className="text-xs text-muted">{t(`scan.units.${u}`)}</dt>
                    <dd className="text-3xl font-extrabold text-gold" data-testid={`scan-${u}`}>
                      {fmt(v ?? 0, lang)}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-sm">{t('scan.spread', { n: distinct.size, min: fmt(Math.min(...distinct), lang), max: fmt(Math.max(...distinct), lang) })}</p>
              {letters !== null && (
                <button type="button" onClick={() => set({ m: 'hunt', n: String(letters), u: 'letters', s: a && b && a.surah === b.surah ? String(a.surah) : 'all' })} className="mt-3 rounded-full border border-teal px-4 py-1.5 text-sm font-semibold text-teal hover:bg-teal hover:text-navy">
                  {t('scan.huntThis', { n: fmt(letters, lang) })}
                </button>
              )}
            </>
          )}
        </Card>
      </div>
      {rows && (
        <Card>
          <CardTitle>{t('scan.allRecipes')}</CardTitle>
          <label className="mb-3 flex items-center gap-2 text-sm">
            {t('scan.target')}
            <input
              value={q.t ?? ''}
              onChange={(e) => set({ t: e.target.value.replace(/\D/g, '') })}
              inputMode="numeric"
              dir="ltr"
              data-testid="scan-target"
              className="w-28 rounded-lg border border-white/15 bg-navy px-2 py-1 font-mono"
            />
          </label>
          {matches !== null && (
            <p className="mb-2 text-sm" data-testid="scan-matches" aria-live="polite">
              {t('scan.matches', { k: matches, n: letterRows.length, target: fmt(target, lang) })}
            </p>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted">
                <tr>
                  <th className="py-1 text-start font-normal">{t('scan.unit')}</th>
                  <th className="py-1 text-start font-normal">{t('scan.recipe')}</th>
                  <th className="py-1 text-end font-normal">{t('scan.value')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {rows.map((x, i) => (
                  <tr key={i} className={x.unit === 'letters' && x.value === target ? 'bg-teal/15' : ''}>
                    <td className="py-1 pe-3">{t(`scan.units.${x.unit}`)}</td>
                    <td className="py-1 pe-3 text-muted">{recipeLabel(t, x.recipe, x.unit)}</td>
                    <td className="py-1 text-end font-mono" dir="ltr">
                      {fmt(x.value, lang)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {span && (
        <Card>
          <details>
            <summary className="cursor-pointer font-semibold">{t('scan.span', { n: fmt(span.tokens.length, lang) })}</summary>
            <p dir="rtl" lang="ar" className="mt-3 font-arabic text-xl leading-loose">
              {span.tokens.map((tok, k) => (
                <span key={k} className={k === 0 || (!span.cut && k === span.tokens.length - 1) ? 'rounded bg-gold/30 px-0.5 text-gold' : tok.basmala ? 'text-muted' : ''}>
                  {tok.text}{' '}
                </span>
              ))}
              {span.cut && <span className="text-muted">…</span>}
            </p>
          </details>
        </Card>
      )}
    </div>
  )
}

function HuntView({ corpus, q, set }: { corpus: Corpus; q: Query; set: (p: Query) => void }) {
  const { t } = useTranslation()
  const lang = useLang()
  const n = Number(q.n ?? 861)
  const unit = (UNITS as string[]).includes(q.u) ? (q.u as DistanceUnit) : 'letters'
  const sNum = Number(q.s ?? 53)
  const scope: Scope = q.s === 'all' ? 'all' : Number.isInteger(sNum) && sNum >= 1 && sNum <= 114 ? sNum : 53
  const r = recipeOf(q)
  const rKey = JSON.stringify(r)
  const valid = Number.isInteger(n) && n > 0
  const result = useMemo(() => (valid ? huntPairs(corpus, n, unit, JSON.parse(rKey) as DistanceRecipe, scope, 30) : null), [corpus, n, unit, rKey, scope, valid])
  const near = useMemo(() => (valid ? huntNeighbours(corpus, n, unit, JSON.parse(rKey) as DistanceRecipe, scope) : null), [corpus, n, unit, rKey, scope, valid])
  const peak = near ? Math.max(1, result?.count ?? 0, ...near.counts.map((c) => c.count)) : 1
  return (
    <div className="space-y-5">
      <div className="grid gap-5 md:grid-cols-[1fr_2fr]">
        <Card>
          <CardTitle>{t('scan.huntSetup')}</CardTitle>
          <label className="flex items-center justify-between gap-2 py-1.5 text-sm">
            {t('scan.number')}
            <input value={q.n ?? '861'} onChange={(e) => set({ n: e.target.value.replace(/\D/g, '') })} inputMode="numeric" dir="ltr" data-testid="hunt-n" className="w-28 rounded-lg border border-white/15 bg-navy px-2 py-1 font-mono" />
          </label>
          <Segmented label={t('scan.unit')} value={unit} options={UNITS.map((u) => ({ value: u, label: t(`scan.units.${u}`) }))} onChange={(u) => set({ u })} />
          <RecipeBox q={q} set={set} unit={unit} />
          <Toggle label={t('scan.wholeQuran')} checked={scope === 'all'} onChange={(v) => set({ s: v ? 'all' : '53' })} />
          {scope !== 'all' && (
            <label className="flex items-center justify-between gap-2 py-1.5 text-sm">
              {t('scan.surah')}
              <input type="number" min={1} max={114} value={scope} onChange={(e) => set({ s: e.target.value })} dir="ltr" className="w-20 rounded-lg border border-white/15 bg-navy px-2 py-1 font-mono" />
            </label>
          )}
        </Card>
        <Card>
          <CardTitle>{t('scan.result')}</CardTitle>
          {result && near ? (
            <>
              <p className="text-lg" aria-live="polite">
                <span className="text-4xl font-extrabold text-gold" data-testid="hunt-count">
                  {fmt(result.count, lang)}
                </span>{' '}
                {t('scan.huntResult', { n: fmt(n, lang), unit: t(`scan.units.${unit}`), scope: scope === 'all' ? t('scan.inQuran') : t('scan.inSurah', { s: scope }), tokens: fmt(result.tokens, lang) })}
              </p>
              <p className="mt-2 text-sm">{t('scan.neighbours', { mean: fmt(near.mean, lang, 1), from: near.counts[0].n, to: near.counts[near.counts.length - 1].n, k: near.withHit, total: near.counts.length })}</p>
              <div className="mt-3 flex h-24 items-end gap-0.5" aria-hidden="true">
                {[...near.counts, { n, count: result.count }]
                  .sort((x, y) => x.n - y.n)
                  .map((c) => (
                    <div key={c.n} title={`${c.n}: ${c.count}`} className={`flex-1 rounded-t ${c.n === n ? 'bg-gold' : 'bg-teal/50'}`} style={{ height: `${Math.max(2, (c.count / peak) * 100)}%` }} />
                  ))}
              </div>
              <p className="mt-1 text-xs text-muted">{t('scan.chartNote')}</p>
            </>
          ) : (
            <p className="text-rose">{t('scan.badNumber')}</p>
          )}
        </Card>
      </div>
      {result && result.examples.length > 0 && (
        <Card>
          <CardTitle>{t('scan.examples', { n: result.examples.length })}</CardTitle>
          <ul className="divide-y divide-white/5 text-sm">
            {result.examples.map(([x, y], i) => {
              const body = (
                <>
                  <span className="font-mono text-xs text-muted" dir="ltr">
                    {x.basmala ? `${x.surah}:${x.ayah}:B` : refText(x)} → {y.basmala ? `${y.surah}:${y.ayah}:B` : refText(y)}
                  </span>
                  <span lang="ar" dir="rtl" className="font-arabic text-lg">
                    {x.text} … {y.text}
                  </span>
                </>
              )
              const row = 'flex w-full flex-wrap items-baseline gap-x-3 py-1.5 text-start'
              return (
                <li key={i}>
                  {/* Basmala words have no verse position, so they cannot be opened in the distance view. */}
                  {x.basmala || y.basmala ? (
                    <div className={row}>{body}</div>
                  ) : (
                    <button type="button" onClick={() => set({ m: 'distance', a: refText(x), b: refText(y), t: String(n) })} className={`${row} hover:text-teal`}>
                      {body}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </Card>
      )}
    </div>
  )
}

function RatioView({ corpus, q, set }: { corpus: Corpus; q: Query; set: (p: Query) => void }) {
  const { t } = useTranslation()
  const lang = useLang()
  const x = Number(q.x ?? 1.711)
  const tol = Number(q.tol ?? 0.35)
  const which = (SETS as string[]).includes(q.set) ? (q.set as RatioSet) : 'surah'
  const valid = x > 0 && tol > 0 && tol <= 20
  const result = useMemo(() => (valid ? ratioHits(corpus, x, tol / 100, which) : null), [corpus, x, tol, which, valid])
  const name = (id: number) => corpus.surahs[id - 1].nameTranslit
  return (
    <div className="grid gap-5 md:grid-cols-[1fr_2fr]">
      <Card>
        <CardTitle>{t('scan.ratioSetup')}</CardTitle>
        <label className="flex items-center justify-between gap-2 py-1.5 text-sm">
          {t('scan.ratioTarget')}
          <input value={q.x ?? '1.711'} onChange={(e) => set({ x: e.target.value.replace(/[^\d.]/g, '') })} inputMode="decimal" dir="ltr" data-testid="ratio-x" className="w-28 rounded-lg border border-white/15 bg-navy px-2 py-1 font-mono" />
        </label>
        <label className="flex items-center justify-between gap-2 py-1.5 text-sm">
          {t('scan.tolerance')}
          <input value={q.tol ?? '0.35'} onChange={(e) => set({ tol: e.target.value.replace(/[^\d.]/g, '') })} inputMode="decimal" dir="ltr" className="w-28 rounded-lg border border-white/15 bg-navy px-2 py-1 font-mono" />
        </label>
        <Segmented label={t('scan.ratioSet')} value={which} options={SETS.map((s) => ({ value: s, label: t(`scan.sets.${s}`) }))} onChange={(s) => set({ set: s })} />
        <p className="mt-2 text-xs text-muted">{t('scan.ratioHelp')}</p>
      </Card>
      <Card>
        <CardTitle>{t('scan.result')}</CardTitle>
        {result ? (
          <>
            <p className="text-lg" aria-live="polite">
              <span className="text-4xl font-extrabold text-gold" data-testid="ratio-count">
                {fmt(result.hits.length, lang)}
              </span>{' '}
              {t('scan.ratioResult', { total: fmt(result.total, lang), x: q.x ?? '1.711', tol: q.tol ?? '0.35' })}
            </p>
            <p className="mt-2 text-sm">{t('scan.ratioRandom', { p: fmt(result.randomShare * 100, lang, 1) })}</p>
            <ul className="mt-3 divide-y divide-white/5 text-sm">
              {result.hits.slice(0, 40).map((h) => (
                <li key={`${h.a}/${h.b}`} className="flex flex-wrap justify-between gap-2 py-1">
                  <span>
                    {which === 'surah' ? `${h.a} / ${h.b}` : `${t(`scan.sets.${which}`)} (${h.a}) / (${h.b})`} <span className="text-xs text-muted">{name(h.a)} / {name(h.b)}</span>
                  </span>
                  <span className="font-mono" dir="ltr">
                    {h.ratio.toFixed(5)} ({h.ratio >= x ? '+' : ''}
                    {fmt((h.ratio / x - 1) * 100, lang, 2)}%)
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-rose">{t('scan.badNumber')}</p>
        )}
      </Card>
    </div>
  )
}

export function Scan() {
  const { t } = useTranslation()
  const corpus = useCorpus()
  const [q, set] = useQuery()
  const m = (MODES as readonly string[]).includes(q.m) ? (q.m as Mode) : 'distance'
  return (
    <div className="space-y-5">
      <PageHeader title={t('scan.title')} lead={t('scan.lead')} />
      <Card>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label={t('scan.title')}>
          {MODES.map((x) => (
            <button
              key={x}
              type="button"
              role="tab"
              aria-selected={m === x}
              data-testid={`scan-tab-${x}`}
              onClick={() => replaceQuery('scan', { m: x })}
              className="rounded-full border border-white/15 px-4 py-1.5 text-sm font-semibold aria-selected:border-teal aria-selected:bg-teal aria-selected:text-navy"
            >
              {t(`scan.tabs.${x}`)}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">{t('scan.caveat')}</p>
      </Card>
      {corpus.status === 'loading' ? (
        <Loading />
      ) : corpus.status === 'error' ? (
        <ErrorNote error={corpus.error} />
      ) : (
        <div role="tabpanel" aria-label={t(`scan.tabs.${m}`)}>
          {m === 'distance' && <DistanceView corpus={corpus.data} q={q} set={set} />}
          {m === 'hunt' && <HuntView corpus={corpus.data} q={q} set={set} />}
          {m === 'ratio' && <RatioView corpus={corpus.data} q={q} set={set} />}
        </div>
      )}
    </div>
  )
}
