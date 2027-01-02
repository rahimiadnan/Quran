import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import dictFile from '../../../../data/curated/ask_dictionary.json'
import { lemmaIndex, lemmasOfRoot, resolveSelection, search, type AskUnit, type DictEntry, type Hit, type LemmaInfo } from '../ask/search'
import { AnimatedNumber } from '../components/AnimatedNumber'
import { EvidenceList } from '../components/EvidenceList'
import { Permalink } from '../components/Permalink'
import { RecipeControls } from '../components/RecipeControls'
import { SurahBarcode } from '../components/SurahBarcode'
import { Card, CardTitle, ErrorNote, Loading, PageHeader, Segmented } from '../components/ui'
import { runRecipe, withDefaults, type Corpus } from '../engine'
import { useCorpus } from '../lib/data'
import { fmt, useLang, type Lang } from '../lib/format'
import { decodeOverrides, encodeOverrides, type RecipeOverrides } from '../lib/permalink'
import { replaceQuery, useRoute } from '../lib/router'

const DICT = (dictFile as unknown as { entries: DictEntry[] }).entries
const CATEGORIES = [...new Set(DICT.map((e) => e.category))]
const byLemma = new Map(DICT.map((e) => [e.lemma.normalize('NFD'), e]))

function gloss(entry: DictEntry | undefined, lang: Lang): string {
  if (!entry) return ''
  return (lang === 'ms' ? entry.ms : entry.en).join(', ')
}

interface AskState {
  q: string
  l?: string
  u?: AskUnit
  r?: RecipeOverrides
}

function toQuery(s: AskState): Record<string, string> {
  const out: Record<string, string> = {}
  if (s.q) out.q = s.q
  if (s.l) out.l = s.l
  if (s.l && s.u === 'root') out.u = 'root'
  if (s.l && s.r && Object.keys(s.r).length) out.r = encodeOverrides(s.r)
  return out
}

function HitList({ hits, selected, onPick }: { hits: (Hit | (LemmaInfo & { entry?: DictEntry }))[]; selected?: string; onPick: (lemma: string) => void }) {
  const { t } = useTranslation()
  const lang = useLang()
  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2" data-testid="ask-hits">
      {hits.map((h) => (
        <li key={h.lemma}>
          <button
            type="button"
            data-testid="ask-hit"
            aria-pressed={selected === h.lemma}
            onClick={() => onPick(h.lemma)}
            className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-start transition hover:border-teal aria-pressed:border-teal aria-pressed:bg-teal/10"
          >
            <span className="min-w-0">
              <span lang="ar" dir="rtl" className="font-arabic text-2xl">
                {h.lemma}
              </span>
              <span className="block truncate text-xs text-muted">{gloss(h.entry, lang) || `${t('ask.root')}: ${h.root ?? '—'}`}</span>
            </span>
            <span className="shrink-0 text-end text-sm font-semibold text-gold">
              {fmt(h.count, lang)}
              <span className="sr-only"> {t('ask.words')}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function Result({ corpus, info, unit, overrides, onUnit, onOverrides }: {
  corpus: Corpus
  info: LemmaInfo
  unit: AskUnit
  overrides: RecipeOverrides
  onUnit: (u: AskUnit) => void
  onOverrides: (o: RecipeOverrides) => void
}) {
  const { t } = useTranslation()
  const lang = useLang()
  const entry = byLemma.get(info.lemma.normalize('NFD'))
  const base = useMemo(() => withDefaults({ unit, target: unit === 'root' ? (info.root ?? '') : info.lemma }), [info, unit])
  const result = useMemo(() => runRecipe(corpus, { ...base, ...overrides }), [corpus, base, overrides])
  const family = useMemo(() => (unit === 'root' && info.root ? lemmasOfRoot(lemmaIndex(corpus), info.root) : []), [corpus, info, unit])
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [info.lemma])
  const note = entry?.note ? (lang === 'ms' ? entry.note.ms : entry.note.en) : null
  return (
    <section aria-labelledby="ask-result" className="space-y-5">
      <Card>
        <h2 id="ask-result" ref={heading} tabIndex={-1} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 outline-none">
          <span lang="ar" dir="rtl" className="font-arabic text-4xl text-gold">
            {unit === 'root' ? info.root : info.lemma}
          </span>
          <span className="text-lg font-bold">{gloss(entry, lang)}</span>
        </h2>
        {info.root && (
          <p className="mt-1 text-sm text-muted">
            {t('ask.root')}:{' '}
            <span lang="ar" dir="rtl" className="font-arabic text-base text-parchment">
              {info.root}
            </span>
          </p>
        )}
        {note && <p className="mt-3 rounded-xl bg-gold/10 p-3 text-sm">{note}</p>}
      </Card>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <Card>
          <CardTitle>{t('claim.recipe')}</CardTitle>
          {info.root && (
            <Segmented<AskUnit>
              label={t('ask.unit')}
              value={unit}
              options={[
                { value: 'lemma', label: t('ask.unitLemma') },
                { value: 'root', label: t('ask.unitRoot') },
              ]}
              onChange={onUnit}
            />
          )}
          <RecipeControls base={base} value={overrides} onChange={onOverrides} />
          <button type="button" onClick={() => onOverrides({})} className="mt-3 rounded-full border border-white/15 px-3 py-1.5 text-xs hover:border-teal">
            {t('claim.reset')}
          </button>
        </Card>
        <Card>
          <p className="text-sm text-muted">{t('claim.yourCount')}</p>
          <AnimatedNumber value={result.count} testId="ask-count" className="text-gradient text-6xl font-extrabold sm:text-7xl" />
          <p className="mt-2 text-sm text-muted">{t('ask.caveat')}</p>
          {family.length > 1 && (
            <p className="mt-3 text-sm">
              {t('ask.family', { n: family.length })}{' '}
              <span lang="ar" dir="rtl" className="font-arabic text-lg">
                {family.map((f) => f.lemma).join(' · ')}
              </span>
            </p>
          )}
          <div className="mt-4">
            <SurahBarcode occurrences={result.occurrences} />
          </div>
        </Card>
      </div>

      <Card>
        <CardTitle>{t('ask.share')}</CardTitle>
        <Permalink path="ask" query={toQuery({ q: '', l: info.lemma, u: unit, r: overrides })} />
      </Card>

      <Card>
        <CardTitle>{t('claim.evidence')}</CardTitle>
        <EvidenceList key={`${info.lemma}-${unit}`} corpus={corpus} occurrences={result.occurrences} />
      </Card>
    </section>
  )
}

function AskView({ corpus }: { corpus: Corpus }) {
  const { t } = useTranslation()
  const route = useRoute()
  const index = lemmaIndex(corpus)
  const [q, setQ] = useState(() => route.query.get('q') ?? '')
  const [category, setCategory] = useState(CATEGORIES[0])
  const selection = useMemo(() => resolveSelection(index, route.query.get('l'), route.query.get('u')), [index, route])
  const overrides = useMemo(() => decodeOverrides(route.query.get('r')), [route])
  const state: AskState = { q, l: selection?.info.lemma, u: selection?.unit, r: overrides }
  const update = (patch: Partial<AskState>) => replaceQuery('ask', toQuery({ ...state, ...patch }))
  const hits = useMemo(() => search(DICT, index, q), [index, q])
  const browse = useMemo(
    () => DICT.filter((e) => e.category === category).flatMap((e) => {
      const info = index.get(e.lemma.normalize('NFD'))
      return info ? [{ ...info, entry: e }] : []
    }),
    [index, category],
  )
  const pick = (lemma: string) => update({ l: lemma, u: 'lemma', r: {} })

  return (
    <div className="space-y-6">
      <Card>
        <label htmlFor="ask-q" className="mb-2 block font-semibold">
          {t('ask.searchLabel')}
        </label>
        <input
          id="ask-q"
          type="search"
          data-testid="ask-search"
          value={q}
          autoComplete="off"
          placeholder={t('ask.placeholder')}
          onChange={(e) => {
            setQ(e.target.value)
            update({ q: e.target.value })
          }}
          className="w-full rounded-xl border border-white/15 bg-navy-2 px-4 py-3 text-lg outline-none focus:border-teal"
        />
        <p className="mt-2 text-xs text-muted">{t('ask.searchHelp')}</p>
        <div className="mt-4">
          {q.trim() ? (
            hits.length ? (
              <>
                <p className="mb-2 text-sm text-muted" role="status">
                  {t('ask.matches', { n: hits.length })}
                </p>
                <HitList hits={hits} selected={selection?.info.lemma} onPick={pick} />
              </>
            ) : (
              <p className="text-sm text-muted" role="status">
                {t('ask.none')}
              </p>
            )
          ) : (
            <>
              <fieldset>
                <legend className="mb-2 text-sm">{t('ask.browse')}</legend>
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={c === category}
                      onClick={() => setCategory(c)}
                      className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold transition hover:border-teal aria-pressed:border-teal aria-pressed:bg-teal aria-pressed:text-navy"
                    >
                      {t(`ask.cat.${c}`)}
                    </button>
                  ))}
                </div>
              </fieldset>
              <HitList hits={browse} selected={selection?.info.lemma} onPick={pick} />
            </>
          )}
        </div>
      </Card>
      {selection ? (
        <Result
          corpus={corpus}
          info={selection.info}
          unit={selection.unit}
          overrides={overrides}
          onUnit={(u) => update({ u, r: {} })}
          onOverrides={(r) => update({ r })}
        />
      ) : (
        <p className="text-center text-sm text-muted">{t('ask.pickHint')}</p>
      )}
    </div>
  )
}

export function Ask() {
  const { t } = useTranslation()
  const corpus = useCorpus()
  return (
    <div>
      <PageHeader title={t('ask.title')} lead={t('ask.lead')} />
      {corpus.status === 'loading' ? <Loading /> : corpus.status === 'error' ? <ErrorNote error={corpus.error} /> : <AskView corpus={corpus.data} />}
    </div>
  )
}
