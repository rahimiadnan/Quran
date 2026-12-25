import { useCallback, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, ErrorNote, Loading, PageHeader } from '../components/ui'
import type { Corpus } from '../engine'
import { useCorpus, useLoad } from '../lib/data'
import { fmt, loc, useLang } from '../lib/format'
import { replaceQuery, useRoute } from '../lib/router'
import { TYPES, type AlignType } from '../tawafuq/align'
import { AtlasView } from '../tawafuq/AtlasView'
import { getLayoutIndex, loadMap, type LayoutIndex, type MapData } from '../tawafuq/data'
import { SpreadView } from '../tawafuq/SpreadView'
import { StackView } from '../tawafuq/StackView'
import { StatsView } from '../tawafuq/StatsView'

const VIEWS = ['atlas', 'spread', 'stack', 'stats'] as const
type View = (typeof VIEWS)[number]

interface MapState {
  view: View
  word: number
  page: number
  tolPct: number
  types: AlignType[]
}

function readState(q: URLSearchParams, map: MapData): MapState {
  const view = (VIEWS as readonly string[]).includes(q.get('v') ?? '') ? (q.get('v') as View) : VIEWS[0]
  const clamp = (v: number, lo: number, hi: number, d: number) => (Number.isFinite(v) && v >= lo && v <= hi ? Math.round(v) : d)
  const types = (q.get('ty') ?? '').split(',').filter((x): x is AlignType => (TYPES as string[]).includes(x))
  return {
    view,
    word: clamp(Number(q.get('w')), 0, map.words.length - 1, 0),
    page: clamp(Number(q.get('p')), 1, map.pages, 1),
    tolPct: clamp(Number(q.get('t')), 1, 6, Math.round(map.defaultTolerance * 100)),
    types: types.length ? types : TYPES,
  }
}

function toQuery(s: MapState): Record<string, string> {
  return { v: s.view, w: String(s.word), p: String(s.page), t: String(s.tolPct), ty: s.types.join(',') }
}

function IndexPanel({ corpus, children }: { corpus: Corpus; children: (index: LayoutIndex) => ReactNode }) {
  const loader = useCallback(() => getLayoutIndex(corpus), [corpus])
  const index = useLoad(loader, 'layout-index')
  if (index.status === 'loading') return <Loading />
  if (index.status === 'error') return <ErrorNote error={index.error} />
  return <>{children(index.data)}</>
}

function SpreadPanel({ corpus, map, state, set }: { corpus: Corpus; map: MapData; state: MapState; set: (p: Partial<MapState>) => void }) {
  return (
    <IndexPanel corpus={corpus}>
      {(index) => (
        <SpreadView
          index={index}
          map={map}
          lemma={map.words[state.word].lemma}
          page={state.page}
          tol={state.tolPct / 100}
          types={state.types}
          onPage={(page) => set({ page })}
          onToggleType={(ty) => set({ types: state.types.includes(ty) ? state.types.filter((x) => x !== ty) : [...state.types, ty] })}
        />
      )}
    </IndexPanel>
  )
}

function Hub({ map }: { map: MapData }) {
  const { t } = useTranslation()
  const lang = useLang()
  const route = useRoute()
  const corpus = useCorpus()
  const state = readState(route.query, map)
  const set = (patch: Partial<MapState>) => replaceQuery('tawafuq', toQuery({ ...state, ...patch }))
  const tolIndex = Math.max(0, map.tolerances.indexOf(state.tolPct / 100))
  const needsCorpus = state.view === 'spread' || state.view === 'stack'

  return (
    <div className="space-y-5">
      <Card>
        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label={t('tawafuq.title')}>
          {VIEWS.map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={state.view === v}
              data-testid={`map-tab-${v}`}
              onClick={() => set({ view: v })}
              className="rounded-full border border-white/15 px-4 py-1.5 text-sm font-semibold aria-selected:border-teal aria-selected:bg-teal aria-selected:text-navy"
            >
              {t(`tawafuq.tabs.${v}`)}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-4 text-sm">
          <label className="flex flex-col gap-1 text-xs text-muted">
            {t('tawafuq.word')}
            <select
              value={state.word}
              data-testid="map-word"
              onChange={(e) => set({ word: Number(e.target.value) })}
              className="rounded-lg border border-white/15 bg-navy-2 px-2 py-1.5 text-sm text-parchment"
            >
              {map.words.map((w, i) => (
                <option key={w.lemma} value={i}>
                  {loc(w.label, lang)} — {w.lemma} ({fmt(w.count, lang)})
                </option>
              ))}
            </select>
          </label>
          {state.view === 'stats' ? (
            <div className="flex flex-col gap-1 text-xs text-muted">
              {t('tawafuq.tol')}
              <div className="flex gap-1.5">
                {map.tolerances.map((tl) => (
                  <button
                    key={tl}
                    type="button"
                    aria-pressed={tl * 100 === state.tolPct}
                    onClick={() => set({ tolPct: tl * 100 })}
                    className="rounded-full border border-white/15 px-3 py-1 text-xs aria-pressed:border-teal aria-pressed:bg-teal aria-pressed:text-navy"
                  >
                    {tl * 100}%
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <label className="flex min-w-[12rem] flex-1 flex-col gap-1 text-xs text-muted">
              {t('tawafuq.tolerance', { t: state.tolPct })}
              <input type="range" min={1} max={6} value={state.tolPct} onChange={(e) => set({ tolPct: Number(e.target.value) })} className="w-full accent-teal" />
            </label>
          )}
        </div>
      </Card>

      {needsCorpus && corpus.status === 'loading' && <Loading />}
      {needsCorpus && corpus.status === 'error' && <ErrorNote error={corpus.error} />}
      {state.view === 'spread' && corpus.status === 'ready' && (
        <Card>
          <SpreadPanel corpus={corpus.data} map={map} state={state} set={set} />
        </Card>
      )}
      {state.view === 'stack' && corpus.status === 'ready' && (
        <Card>
          <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
            <label className="flex items-center gap-2">
              {t('tawafuq.page')}
              <input
                type="number"
                min={1}
                max={map.pages}
                value={state.page}
                data-testid="stack-page"
                onChange={(e) => set({ page: Math.max(1, Math.min(map.pages, Number(e.target.value) || 1)) })}
                className="w-20 rounded-lg border border-white/15 bg-navy-2 px-2 py-1"
              />
            </label>
          </div>
          <IndexPanel corpus={corpus.data}>
            {(index) => <StackView key={`${state.word}-${state.page}`} index={index} lemma={map.words[state.word].lemma} page={state.page} tol={state.tolPct / 100} />}
          </IndexPanel>
        </Card>
      )}
      {state.view === 'atlas' && (
        <Card>
          <AtlasView word={map.words[state.word]} tolPct={Math.round(map.defaultTolerance * 100)} onOpen={(page) => set({ view: 'spread', page })} />
        </Card>
      )}
      {state.view === 'stats' && <StatsView map={map} wordIndex={state.word} tolIndex={tolIndex} onWord={(word) => set({ word })} />}
    </div>
  )
}

export function Tawafuq() {
  const { t } = useTranslation()
  const map = useLoad(loadMap, 'tawafuq-map')
  return (
    <div>
      <PageHeader title={t('tawafuq.title')} lead={t('tawafuq.lead')} />
      <p className="mb-5 rounded-xl border border-gold/40 bg-gold/10 p-3 text-sm">{t('tawafuq.hayrat')}</p>
      {map.status === 'loading' && <Loading />}
      {map.status === 'error' && <ErrorNote error={map.error} />}
      {map.status === 'ready' && <Hub map={map.data} />}
    </div>
  )
}
