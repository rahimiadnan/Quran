import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, ErrorNote, Loading, PageHeader, Segmented } from '../components/ui'
import { VerseBlock } from '../components/VerseBlock'
import type { Corpus } from '../engine'
import { coverage, KNOWN_BOX, queue, review, VOCAB, wordStats, type Cards, type VocabWord } from '../kosa/deck'
import { useCorpus } from '../lib/data'
import { fmt, useLang } from '../lib/format'
import { href, replaceQuery, useRoute } from '../lib/router'
import { localDay, useStored } from '../lib/storage'

const VIEWS = ['learn', 'list'] as const
type View = (typeof VIEWS)[number]

const NEW_OPTIONS = [5, 10, 20] as const

function gloss(w: VocabWord, lang: string) {
  return lang === 'ms' ? w.ms : w.en
}

function useDeck() {
  const [cards, setCards] = useStored<Cards>('kosa.cards', {})
  const [daily, setDaily] = useStored<{ day: number; introduced: number }>('kosa.daily', { day: 0, introduced: 0 })
  const [newPerDay, setNewPerDay] = useStored<number>('kosa.newPerDay', 10)
  return { cards, setCards, daily, setDaily, newPerDay, setNewPerDay }
}

function Flashcard({ corpus, w, rank, onAnswer }: { corpus: Corpus; w: VocabWord; rank: number; onAnswer: (known: boolean) => void }) {
  const { t } = useTranslation()
  const lang = useLang()
  const [flipped, setFlipped] = useState(false)
  const s = wordStats(corpus).get(w.lemma)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return
      if (e.key === ' ') {
        e.preventDefault()
        setFlipped(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div className="space-y-4" data-testid="flashcard">
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-gold/30 bg-navy-2/70 p-6 text-center">
        <span className="text-xs text-muted">
          #{rank} · {t('kosa.times', { n: fmt(s?.count ?? 0, lang) })}
        </span>
        <span lang="ar" dir="rtl" className="font-arabic text-6xl leading-relaxed text-gold" data-testid="flashcard-word">
          {w.lemma}
        </span>
        {flipped ? (
          <>
            <span className="text-2xl font-bold" data-testid="flashcard-gloss">
              {gloss(w, lang)}
            </span>
            {lang === 'ms' && <span className="text-sm text-muted">{w.en}</span>}
            {s?.root && (
              <span className="text-sm text-muted">
                {t('kosa.root')}{' '}
                <span lang="ar" dir="rtl" className="font-arabic text-lg">
                  {[...s.root].join(' ')}
                </span>
              </span>
            )}
          </>
        ) : (
          <button type="button" onClick={() => setFlipped(true)} data-testid="flashcard-flip" className="mt-2 rounded-full border border-teal px-5 py-2 font-semibold text-teal hover:bg-teal hover:text-navy">
            {t('kosa.show')}
          </button>
        )}
      </div>
      {flipped && s && (
        <>
          <VerseBlock corpus={corpus} reference={`${s.example.surah}:${s.example.ayah}`} highlight={(a) => (a === s.example.ayah ? [s.example.word] : [])} />
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => onAnswer(false)} data-testid="flashcard-again" className="rounded-xl border border-rose/50 bg-rose/10 py-3 font-semibold text-rose">
              {t('kosa.again')}
            </button>
            <button type="button" onClick={() => onAnswer(true)} data-testid="flashcard-know" className="rounded-xl border border-teal/60 bg-teal/15 py-3 font-semibold text-teal">
              {t('kosa.know')}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

function Learn({ corpus }: { corpus: Corpus }) {
  const { t } = useTranslation()
  const lang = useLang()
  const { cards, setCards, daily, setDaily, newPerDay, setNewPerDay } = useDeck()
  const today = localDay()
  const introduced = daily.day === today ? daily.introduced : 0
  // The queue is fixed when the session starts so answered cards do not reshuffle the order.
  const [session, setSession] = useState(() => queue(cards, today, newPerDay - introduced))
  const [i, setI] = useState(0)
  const stats = wordStats(corpus)
  const cov = coverage(cards, stats, corpus.words.length)
  const rankOf = useMemo(() => new Map(VOCAB.map((w, k) => [w.lemma, k + 1])), [])
  const lemma = session[i]
  const w = lemma ? VOCAB[rankOf.get(lemma)! - 1] : undefined
  const answer = (known: boolean) => {
    if (!lemma) return
    if (!cards[lemma]) setDaily({ day: today, introduced: introduced + 1 })
    setCards((c) => ({ ...c, [lemma]: review(c[lemma], known, today) }))
    // A forgotten card comes back at the end of this session.
    if (!known) setSession((s) => [...s, lemma])
    setI((x) => x + 1)
  }
  const restart = (n: number) => {
    setNewPerDay(n)
    setSession(queue(cards, today, n - introduced))
    setI(0)
  }
  return (
    <div className="space-y-5">
      <Card>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="text-2xl font-extrabold text-gold" data-testid="kosa-known">
              {cov.known}
            </p>
            <p className="text-xs text-muted">{t('kosa.knownWords')}</p>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-gold">{fmt(cov.share * 100, lang, 1)}%</p>
            <p className="text-xs text-muted">{t('kosa.coverage')}</p>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-gold">{Object.keys(cards).length}</p>
            <p className="text-xs text-muted">{t('kosa.seen')}</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">{t('kosa.coverageHelp', { total: fmt(corpus.words.length, lang) })}</p>
      </Card>
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Segmented label={t('kosa.newPerDay')} value={String(newPerDay)} options={NEW_OPTIONS.map((n) => ({ value: String(n), label: String(n) }))} onChange={(v) => restart(Number(v))} />
          <p className="text-sm text-muted" aria-live="polite">
            {t('kosa.left', { n: Math.max(0, session.length - i) })}
          </p>
        </div>
        {w ? (
          <Flashcard key={`${lemma}-${i}`} corpus={corpus} w={w} rank={rankOf.get(w.lemma)!} onAnswer={answer} />
        ) : (
          <p className="py-8 text-center text-lg text-teal" data-testid="kosa-done">
            {t('kosa.doneToday')}
          </p>
        )}
      </Card>
    </div>
  )
}

const PAGE = 100

function List({ corpus }: { corpus: Corpus }) {
  const { t } = useTranslation()
  const lang = useLang()
  const { cards } = useDeck()
  const stats = wordStats(corpus)
  const [page, setPage] = useState(0)
  const [q, setQ] = useState('')
  const filtered = VOCAB.map((w, k) => ({ w, rank: k + 1 })).filter(({ w }) => {
    const s = q.trim().toLowerCase()
    return !s || w.lemma.includes(s) || w.ms.toLowerCase().includes(s) || w.en.toLowerCase().includes(s)
  })
  const rows = q.trim() ? filtered : filtered.slice(page * PAGE, page * PAGE + PAGE)
  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('kosa.search')} data-testid="kosa-search" className="min-w-0 flex-1 rounded-xl border border-white/15 bg-navy px-3 py-2" />
        {!q.trim() && (
          <div className="flex flex-wrap gap-1" role="group" aria-label={t('kosa.pages')}>
            {[0, 1, 2, 3, 4].map((p) => (
              <button key={p} type="button" aria-pressed={page === p} onClick={() => setPage(p)} className="rounded-full border border-white/15 px-3 py-1 text-xs aria-pressed:border-teal aria-pressed:bg-teal aria-pressed:text-navy">
                {p * PAGE + 1}–{p * PAGE + PAGE}
              </button>
            ))}
          </div>
        )}
      </div>
      <ol className="divide-y divide-white/5" data-testid="kosa-list">
        {rows.map(({ w, rank }) => {
          const box = cards[w.lemma]?.box ?? 0
          return (
            <li key={w.lemma} className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 py-2">
              <span className="text-xs text-muted">{rank}</span>
              <span className="flex min-w-0 flex-wrap items-baseline gap-x-3">
                <a href={href('ask', { l: w.lemma })} lang="ar" dir="rtl" className="font-arabic text-2xl text-gold hover:text-teal">
                  {w.lemma}
                </a>
                <span className="text-sm">{gloss(w, lang)}</span>
              </span>
              <span className="text-end">
                <span className="block font-mono text-sm">{fmt(stats.get(w.lemma)?.count ?? 0, lang)}</span>
                <span className={`text-xs ${box >= KNOWN_BOX ? 'text-teal' : box > 0 ? 'text-gold' : 'text-muted'}`}>
                  {box >= KNOWN_BOX ? t('kosa.status.known') : box > 0 ? t('kosa.status.learning') : t('kosa.status.new')}
                </span>
              </span>
            </li>
          )
        })}
      </ol>
      <p className="mt-3 text-xs text-muted">{t('kosa.listNote')}</p>
    </Card>
  )
}

export function Kosa() {
  const { t } = useTranslation()
  const route = useRoute()
  const corpus = useCorpus()
  const v = (VIEWS as readonly string[]).includes(route.query.get('v') ?? '') ? (route.query.get('v') as View) : 'learn'
  return (
    <div className="space-y-5">
      <PageHeader title={t('kosa.title')} lead={t('kosa.lead')} />
      <Card>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label={t('kosa.title')}>
          {VIEWS.map((x) => (
            <button
              key={x}
              type="button"
              role="tab"
              aria-selected={v === x}
              data-testid={`kosa-tab-${x}`}
              onClick={() => replaceQuery('kosa', { v: x })}
              className="rounded-full border border-white/15 px-4 py-1.5 text-sm font-semibold aria-selected:border-teal aria-selected:bg-teal aria-selected:text-navy"
            >
              {t(`kosa.tabs.${x}`)}
            </button>
          ))}
        </div>
      </Card>
      {corpus.status === 'loading' ? (
        <Loading />
      ) : corpus.status === 'error' ? (
        <ErrorNote error={corpus.error} />
      ) : (
        <div role="tabpanel" aria-label={t(`kosa.tabs.${v}`)}>
          {v === 'learn' ? <Learn corpus={corpus.data} /> : <List corpus={corpus.data} />}
        </div>
      )}
    </div>
  )
}
