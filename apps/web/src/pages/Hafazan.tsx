import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardTitle, ErrorNote, Loading, PageHeader, Segmented, Toggle } from '../components/ui'
import { VerseBlock } from '../components/VerseBlock'
import type { Corpus } from '../engine'
import {
  convertDone,
  EMPTY_PROGRESS,
  estimate,
  hint,
  juzOf,
  lessonRef,
  lessons,
  pageOf,
  PATTERNS,
  practiceSteps,
  session,
  START_ORDERS,
  type Lesson,
  type Progress,
  type StartOrder,
} from '../hafazan/plan'
import { useCorpus } from '../lib/data'
import { fmt, useLang } from '../lib/format'
import { replaceQuery, useRoute } from '../lib/router'
import { localDay, useStored } from '../lib/storage'
import { parseVerseRange, quranUrl } from '../lib/verses'

const VIEWS = ['today', 'practice', 'plan', 'guide'] as const
type View = (typeof VIEWS)[number]

interface Settings {
  order: StartOrder
  lines: number
  perWeek: number
  recent: number
  cycle: number
}
const DEFAULT_SETTINGS: Settings = { order: 'juz30', lines: 5, perWeek: 5, recent: 7, cycle: 7 }

function useHafazan(corpus: Corpus) {
  const [stored, setSettings] = useStored<Partial<Settings>>('hafazan.settings', DEFAULT_SETTINGS)
  const [storedProgress, setProgress] = useStored<Partial<Progress>>('hafazan.progress', EMPTY_PROGRESS)
  const settings: Settings = { ...DEFAULT_SETTINGS, ...stored }
  if (!START_ORDERS.includes(settings.order)) settings.order = DEFAULT_SETTINGS.order
  const progress: Progress = { ...EMPTY_PROGRESS, ...storedProgress }
  const all = useMemo(() => lessons(corpus, settings.order, settings.lines), [corpus, settings.order, settings.lines])
  return { settings, setSettings, progress, setProgress, all }
}

function NumberField({ label, value, min, max, onCommit, testid }: { label: string; value: number; min: number; max: number; onCommit: (v: number) => void; testid: string }) {
  const [text, setText] = useState(String(value))
  const commit = () => {
    const v = Math.round(Number(text))
    const clamped = Number.isFinite(v) && text.trim() !== '' ? Math.max(min, Math.min(max, v)) : value
    setText(String(clamped))
    if (clamped !== value) onCommit(clamped)
  }
  return (
    <label className="flex items-center justify-between gap-3 py-1.5 text-sm">
      {label}
      <input
        type="number"
        min={min}
        max={max}
        value={text}
        data-testid={testid}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
        className="w-20 rounded-lg border border-white/15 bg-navy px-2 py-1 font-mono"
      />
    </label>
  )
}

function Where({ corpus, l }: { corpus: Corpus; l: Lesson }) {
  const { t } = useTranslation()
  const lang = useLang()
  const s = corpus.surahs[l.surah - 1]
  return (
    <span className="text-sm">
      <span className="font-semibold">{s.nameTranslit}</span> <span className="font-mono text-xs text-muted">{lessonRef(l)}</span>{' '}
      <span className="text-xs text-muted">
        · {t('hafazan.where', { page: pageOf(l.surah, l.from), juz: juzOf(l.surah, l.from), lines: fmt(l.lines, lang, 1) })}
      </span>
    </span>
  )
}

function practiceHref(l: Lesson) {
  return `#/hafazan?v=practice&r=${encodeURIComponent(lessonRef(l))}`
}

function Today({ corpus }: { corpus: Corpus }) {
  const { t } = useTranslation()
  const lang = useLang()
  const { settings, progress, setProgress, all } = useHafazan(corpus)
  const s = session(all, progress, settings.recent, settings.cycle)
  const doneToday = progress.last === localDay()
  const est = estimate(all, progress.done, settings.perWeek)
  const pct = all.length ? (progress.done / all.length) * 100 : 0
  const finish = () => setProgress({ done: Math.min(all.length, progress.done + (s.sabaq ? 1 : 0)), days: progress.days + 1, last: localDay() })
  const undo = () => setProgress({ done: Math.max(0, progress.done - 1), days: Math.max(0, progress.days - 1), last: null })
  const block = (title: string, desc: string, items: Lesson[], testid: string) => (
    <Card>
      <CardTitle>{title}</CardTitle>
      <p className="mb-2 text-xs text-muted">{desc}</p>
      {items.length === 0 ? (
        <p className="text-sm text-muted">{t('hafazan.nothingYet')}</p>
      ) : (
        <ul className="space-y-1" data-testid={testid}>
          {items.map((l) => (
            <li key={lessonRef(l)} className="flex flex-wrap items-center justify-between gap-2">
              <Where corpus={corpus} l={l} />
              <a href={practiceHref(l)} className="text-xs text-teal underline">
                {t('hafazan.practice')}
              </a>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm text-muted">{t('hafazan.progress')}</p>
            <p className="text-3xl font-extrabold text-gold" data-testid="hafazan-done">
              {fmt(progress.done, lang)} / {fmt(all.length, lang)}
            </p>
          </div>
          <p className="text-sm text-muted">{t('hafazan.estimate', { weeks: fmt(est.weeks, lang, 0), years: fmt(est.years, lang, 1), perWeek: settings.perWeek })}</p>
        </div>
        <div className="mt-3 h-2 rounded-full bg-white/10" aria-hidden="true">
          <div className="h-full rounded-full bg-gradient-to-r from-gold to-teal" style={{ width: `${Math.max(1, pct)}%` }} />
        </div>
      </Card>
      <Card>
        <CardTitle>{t('hafazan.sabaq')}</CardTitle>
        <p className="mb-2 text-xs text-muted">{t('hafazan.sabaqDesc')}</p>
        {s.sabaq ? (
          <>
            <Where corpus={corpus} l={s.sabaq} />
            <div className="mt-3">
              <VerseBlock corpus={corpus} reference={lessonRef(s.sabaq)} translation={false} />
            </div>
            <a href={practiceHref(s.sabaq)} data-testid="hafazan-start" className="mt-3 inline-block rounded-full bg-gradient-to-r from-gold to-[#f3c873] px-5 py-2 font-bold text-navy">
              {t('hafazan.startPractice')}
            </a>
          </>
        ) : (
          <p className="text-teal">{t('hafazan.complete')}</p>
        )}
      </Card>
      {block(t('hafazan.sabqi'), t('hafazan.sabqiDesc', { n: settings.recent }), s.sabqi, 'hafazan-sabqi')}
      {block(t('hafazan.manzil'), t('hafazan.manzilDesc', { part: s.manzilPart, parts: s.manzilParts }), s.manzil, 'hafazan-manzil')}
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={finish}
            disabled={doneToday}
            data-testid="hafazan-finish"
            className="rounded-full border border-teal px-5 py-2 font-semibold text-teal hover:bg-teal hover:text-navy disabled:cursor-not-allowed disabled:opacity-50"
          >
            {doneToday ? t('hafazan.finished') : t('hafazan.finish')}
          </button>
          {progress.done > 0 && (
            <button type="button" onClick={undo} className="text-sm text-muted underline">
              {t('hafazan.undo')}
            </button>
          )}
        </div>
        <p className="mt-2 text-xs text-muted">{t('hafazan.deviceNote')}</p>
      </Card>
    </div>
  )
}

type Mode = 'hint' | 'hide'

function HiddenVerse({ corpus, surah, ayah, mode }: { corpus: Corpus; surah: number; ayah: number; mode: Mode }) {
  const a = corpus.ayahs.find((x) => x.surah === surah && x.ayah === ayah)
  const [shown, setShown] = useState<Set<number>>(new Set())
  if (!a) return null
  const tokens = a.text.split(' ').slice(a.basmalaPrefixWords)
  return (
    <p dir="rtl" lang="ar" className="font-arabic text-2xl leading-loose">
      {tokens.map((tok, i) => (
        <button
          key={i}
          type="button"
          onClick={() => setShown((s) => new Set(s).add(i))}
          className={`me-2 rounded px-0.5 ${shown.has(i) ? 'text-parchment' : 'text-gold/70 hover:bg-white/10'}`}
          aria-label={shown.has(i) ? tok : `${i + 1}`}
        >
          {shown.has(i) ? tok : mode === 'hint' ? hint(tok) : '⋯'}
        </button>
      ))}
      <span className="text-base text-muted">﴿{ayah}﴾</span>
    </p>
  )
}

function Practice({ corpus, reference }: { corpus: Corpus; reference: string }) {
  const { t } = useTranslation()
  const lang = useLang()
  const r = parseVerseRange(reference)
  const valid = r && r.surah >= 1 && r.surah <= 114 && r.from >= 1 && r.to >= r.from && r.to <= corpus.surahs[r.surah - 1].ayahCount
  const [patternId, setPatternId] = useStored('hafazan.pattern', PATTERNS[0].id)
  const [mode, setMode] = useStored<Mode>('hafazan.mode', 'hint')
  const pattern = PATTERNS.find((p) => p.id === patternId) ?? PATTERNS[0]
  const steps = valid && r ? practiceSteps(r.from, r.to, pattern) : []
  const [pos, setPos] = useState({ step: 0, count: 0 })
  const [text, setText] = useState(reference)
  if (!valid || !r) {
    return (
      <Card>
        <p className="text-rose">{t('hafazan.badRange')}</p>
      </Card>
    )
  }
  const step = steps[Math.min(pos.step, steps.length - 1)]
  const finished = pos.step >= steps.length
  const tap = () =>
    setPos((p) => {
      const target = steps[p.step]?.target ?? 0
      return p.count + 1 >= target ? { step: p.step + 1, count: 0 } : { step: p.step, count: p.count + 1 }
    })
  const go = (d: number) => setPos((p) => ({ step: Math.max(0, Math.min(steps.length, p.step + d)), count: 0 }))
  const shownVerses = step.phase === 'link' ? Array.from({ length: step.verse - r.from + 1 }, (_, i) => r.from + i) : [step.verse]
  return (
    <div className="space-y-5">
      <Card>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            replaceQuery('hafazan', { v: 'practice', r: text.trim() })
            setPos({ step: 0, count: 0 })
          }}
        >
          <label className="text-sm">
            {t('hafazan.passage')}
            <input value={text} onChange={(e) => setText(e.target.value)} dir="ltr" placeholder="67:1-5" data-testid="practice-range" className="ms-2 w-28 rounded-lg border border-white/15 bg-navy px-2 py-1 font-mono" />
          </label>
          <button type="submit" className="rounded-full border border-teal px-3 py-1 text-sm text-teal">
            {t('hafazan.load')}
          </button>
          <a href={quranUrl(reference)} target="_blank" rel="noopener noreferrer" className="text-sm text-teal underline">
            {t('verse.listen')}
          </a>
        </form>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Segmented label={t('hafazan.pattern')} value={pattern.id} options={PATTERNS.map((p) => ({ value: p.id, label: t(`hafazan.patterns.${p.id}`) }))} onChange={(id) => {
            setPatternId(id)
            setPos({ step: 0, count: 0 })
          }} />
          <Segmented
            label={t('hafazan.memoryMode')}
            value={mode}
            options={[
              { value: 'hint', label: t('hafazan.modes.hint') },
              { value: 'hide', label: t('hafazan.modes.hide') },
            ]}
            onChange={setMode}
          />
        </div>
      </Card>
      <Card>
        {finished ? (
          <div className="space-y-3 text-center">
            <p className="text-2xl font-bold text-teal" data-testid="practice-done">
              {t('hafazan.practiceDone')}
            </p>
            <button type="button" onClick={() => setPos({ step: 0, count: 0 })} className="rounded-full border border-white/15 px-4 py-1.5 text-sm">
              {t('hafazan.again')}
            </button>
          </div>
        ) : (
          <>
            <p className="text-sm text-muted">
              {t('hafazan.stepOf', { n: pos.step + 1, total: steps.length })} · {t(`hafazan.phases.${step.phase}`, { v: step.verse, from: r.from })}
            </p>
            <div className="mt-3 space-y-2" key={`${pos.step}`}>
              {step.phase === 'look' ? (
                <VerseBlock corpus={corpus} reference={`${r.surah}:${step.verse}`} showRef={false} />
              ) : (
                shownVerses.map((v) => <HiddenVerse key={v} corpus={corpus} surah={r.surah} ayah={v} mode={mode} />)
              )}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button type="button" onClick={tap} data-testid="practice-tap" className="rounded-full bg-gradient-to-r from-gold to-[#f3c873] px-6 py-3 text-lg font-bold text-navy">
                +1 · {fmt(pos.count, lang)} / {fmt(step.target, lang)}
              </button>
              <button type="button" onClick={() => go(-1)} className="text-sm text-muted underline">
                {t('hafazan.back')}
              </button>
              <button type="button" onClick={() => go(1)} className="text-sm text-muted underline">
                {t('hafazan.skip')}
              </button>
            </div>
            {step.phase !== 'look' && <p className="mt-2 text-xs text-muted">{t('hafazan.tapReveal')}</p>}
          </>
        )}
      </Card>
    </div>
  )
}

function Plan({ corpus }: { corpus: Corpus }) {
  const { t } = useTranslation()
  const lang = useLang()
  const { settings, setSettings, progress, setProgress, all } = useHafazan(corpus)
  const est = estimate(all, progress.done, settings.perWeek)
  const number = (k: 'lines' | 'perWeek' | 'recent' | 'cycle', min: number, max: number) => (
    <NumberField
      key={`${k}-${settings[k]}`}
      label={t(`hafazan.settings.${k}`)}
      value={settings[k]}
      min={min}
      max={max}
      testid={`hafazan-${k}`}
      onCommit={(v) => {
        if (k === 'lines') {
          // Keep the same memorised verses when lessons change size.
          const next = lessons(corpus, settings.order, v)
          setProgress({ ...progress, done: convertDone(all, progress.done, next) })
        }
        setSettings({ ...settings, [k]: v })
      }}
    />
  )
  const changeOrder = (order: StartOrder) => {
    if (progress.done > 0 && !window.confirm(t('hafazan.resetConfirm'))) return
    setSettings({ ...settings, order })
    setProgress(EMPTY_PROGRESS)
  }
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Card>
        <CardTitle>{t('hafazan.settingsTitle')}</CardTitle>
        <Segmented label={t('hafazan.order')} value={settings.order} options={START_ORDERS.map((o) => ({ value: o, label: t(`hafazan.orders.${o}`) }))} onChange={changeOrder} />
        <p className="text-xs text-muted">{t(`hafazan.ordersHelp.${settings.order}`)}</p>
        {number('lines', 1, 30)}
        {number('perWeek', 1, 7)}
        {number('recent', 1, 30)}
        {number('cycle', 1, 30)}
        <p className="mt-2 text-xs text-muted">{t('hafazan.linesNote')}</p>
      </Card>
      <Card>
        <CardTitle>{t('hafazan.planTitle')}</CardTitle>
        <p className="text-sm" data-testid="hafazan-plan">
          {t('hafazan.planSummary', { lessons: fmt(all.length, lang), lines: settings.lines, perWeek: settings.perWeek, weeks: fmt(est.weeks, lang, 0), years: fmt(est.years, lang, 1) })}
        </p>
        <ol className="mt-3 max-h-80 space-y-1 overflow-y-auto text-sm">
          {all.slice(0, 60).map((l, i) => (
            <li key={lessonRef(l)} className={i < progress.done ? 'text-muted line-through' : ''}>
              <span className="me-2 font-mono text-xs text-muted">{i + 1}.</span>
              <Where corpus={corpus} l={l} />
            </li>
          ))}
        </ol>
        {all.length > 60 && <p className="mt-2 text-xs text-muted">{t('hafazan.more', { n: fmt(all.length - 60, lang) })}</p>}
        <button
          type="button"
          onClick={() => window.confirm(t('hafazan.resetConfirm')) && setProgress(EMPTY_PROGRESS)}
          className="mt-3 text-sm text-rose underline"
        >
          {t('hafazan.reset')}
        </button>
      </Card>
    </div>
  )
}

const SOURCES = [
  { name: 'MuslimMatters — 13 Steps to Memorize the Quran (Yasir Qadhi)', url: 'https://muslimmatters.org/2009/10/27/13-steps-to-memorize-the-quran-by-yasir-qadhi/' },
  { name: 'IIUM — Memorising the Quran', url: 'https://www.iium.edu.my/deed/quran/memory.html' },
  { name: 'How to Memorise the Quran — spaced repetition', url: 'https://howtomemorisethequran.com/memorize-quran-really-well/' },
  { name: 'Yaqeen Institute — How to become a hafiz', url: 'https://yaqeeninstitute.org/read/blog/how-to-become-a-hafiz-inspiration-to-memorize-quran-blog' },
]

function Guide() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  return (
    <div className="space-y-5">
      {(['loop', 'pattern', 'anchors', 'order', 'consistency'] as const).map((k) => (
        <Card key={k}>
          <CardTitle>{t(`hafazan.guide.${k}.title`)}</CardTitle>
          <p className="text-sm leading-relaxed">{t(`hafazan.guide.${k}.body`)}</p>
        </Card>
      ))}
      <Card>
        <Toggle label={t('hafazan.guide.sources')} checked={open} onChange={setOpen} />
        {open && (
          <ul className="mt-2 space-y-1 text-sm">
            {SOURCES.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-teal underline">
                  {s.name}
                </a>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

export function Hafazan() {
  const { t } = useTranslation()
  const route = useRoute()
  const corpus = useCorpus()
  const v = (VIEWS as readonly string[]).includes(route.query.get('v') ?? '') ? (route.query.get('v') as View) : 'today'
  return (
    <div className="space-y-5">
      <PageHeader title={t('hafazan.title')} lead={t('hafazan.lead')} />
      <Card>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label={t('hafazan.title')}>
          {VIEWS.map((x) => (
            <button
              key={x}
              type="button"
              role="tab"
              aria-selected={v === x}
              data-testid={`hafazan-tab-${x}`}
              onClick={() => replaceQuery('hafazan', { v: x })}
              className="rounded-full border border-white/15 px-4 py-1.5 text-sm font-semibold aria-selected:border-teal aria-selected:bg-teal aria-selected:text-navy"
            >
              {t(`hafazan.tabs.${x}`)}
            </button>
          ))}
        </div>
      </Card>
      {v === 'guide' ? (
        <Guide />
      ) : corpus.status === 'loading' ? (
        <Loading />
      ) : corpus.status === 'error' ? (
        <ErrorNote error={corpus.error} />
      ) : (
        <div role="tabpanel" aria-label={t(`hafazan.tabs.${v}`)}>
          {v === 'today' && <Today corpus={corpus.data} />}
          {v === 'practice' && <PracticeRoute corpus={corpus.data} reference={route.query.get('r')} />}
          {v === 'plan' && <Plan corpus={corpus.data} />}
        </div>
      )}
    </div>
  )
}

function PracticeRoute({ corpus, reference }: { corpus: Corpus; reference: string | null }) {
  const { settings, progress, all } = useHafazan(corpus)
  const fallback = session(all, progress, settings.recent, settings.cycle).sabaq ?? all[0]
  const ref = reference ?? lessonRef(fallback)
  return <Practice key={ref} corpus={corpus} reference={ref} />
}
