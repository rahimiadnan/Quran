import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatedNumber } from '../components/AnimatedNumber'
import { RecipeControls } from '../components/RecipeControls'
import { Card, ErrorNote, Loading, PageHeader } from '../components/ui'
import { runRecipe, skeletonLetters, withDefaults, type Corpus } from '../engine'
import { CLAIMS, useCorpus } from '../lib/data'
import { fmt, useLang } from '../lib/format'
import type { RecipeOverrides } from '../lib/permalink'
import { href } from '../lib/router'

export const BADGE_KEY = 'badge:explorer'

function StepNav({ step, canNext }: { step: number; canNext: boolean }) {
  const { t } = useTranslation()
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
      <div className="flex gap-2">
        {step > 1 && (
          <a href={href(`learn/${step - 1}`)} className="rounded-full border border-white/15 px-4 py-2 text-sm hover:border-teal">
            {t('common.back')}
          </a>
        )}
        {step < 3 && (
          <a
            href={canNext ? href(`learn/${step + 1}`) : undefined}
            aria-disabled={!canNext}
            data-testid="learn-next"
            className="rounded-full bg-gradient-to-r from-gold to-[#f3c873] px-5 py-2 text-sm font-bold text-navy aria-disabled:pointer-events-none aria-disabled:opacity-40"
          >
            {t('common.next')}
          </a>
        )}
      </div>
      <a href={href('claims')} className="text-sm text-muted underline hover:text-parchment">
        {t('learn.skip')}
      </a>
    </div>
  )
}

function StepOne({ corpus }: { corpus: Corpus }) {
  const { t } = useTranslation()
  const basmala = corpus.ayahs[0]
  const letters = skeletonLetters(basmala.text)
  const [tapped, setTapped] = useState<Set<number>>(new Set())
  const done = tapped.size === letters.length
  return (
    <>
      <p className="mb-4">{t('learn.s1.intro')}</p>
      <p lang="ar" dir="rtl" className="mb-4 text-center font-arabic text-3xl leading-loose">
        {basmala.text}
      </p>
      <div dir="rtl" className="flex flex-wrap justify-center gap-2">
        {letters.map((ch, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={tapped.has(i)}
            data-testid="letter"
            onClick={() => setTapped(new Set(tapped).add(i))}
            className="grid size-11 place-items-center rounded-xl border border-white/15 font-arabic text-2xl transition aria-pressed:border-teal aria-pressed:bg-teal/25"
          >
            {ch}
          </button>
        ))}
      </div>
      <p className="mt-4 text-center text-lg font-bold" aria-live="polite">
        {done ? <span className="text-teal">{t('learn.s1.done')}</span> : t('learn.s1.progress', { n: tapped.size })}
      </p>
      {tapped.size > 0 && (
        <p className="text-center">
          <button type="button" onClick={() => setTapped(new Set())} className="text-sm text-muted underline">
            {t('learn.s1.reset')}
          </button>
        </p>
      )}
      <StepNav step={1} canNext={done} />
    </>
  )
}

function StepTwo({ corpus }: { corpus: Corpus }) {
  const { t } = useTranslation()
  const lang = useLang()
  const claim = CLAIMS.find((c) => c.id === 'art-yawm-365')!
  const base = useMemo(() => {
    const check = claim.checks[0]
    return withDefaults(check.type === 'count' ? check.recipe : {})
  }, [claim])
  const [overrides, setOverrides] = useState<RecipeOverrides>({})
  const count = useMemo(() => runRecipe(corpus, { ...base, ...overrides }).count, [corpus, base, overrides])
  const [seen, setSeen] = useState<number[]>([])
  const distinct = seen.includes(count) ? seen : [...seen, count]
  if (distinct !== seen) setSeen(distinct)
  return (
    <>
      <p className="mb-4">{t('learn.s2.intro')}</p>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <RecipeControls base={base} value={overrides} onChange={setOverrides} />
        </Card>
        <Card className="flex flex-col items-center justify-center text-center">
          <AnimatedNumber value={count} testId="learn-count" className="text-gradient text-7xl font-extrabold" />
          <p className="mt-2 text-sm text-muted">{t('learn.s2.goal', { n: Math.min(3, distinct.length) })}</p>
          <p className="mt-1 font-mono text-xs text-muted" dir="ltr">
            {distinct.map((v) => fmt(v, lang)).join(' · ')}
          </p>
        </Card>
      </div>
      {distinct.length >= 3 && <p className="mt-4 rounded-xl border border-teal/40 bg-teal/10 p-3 font-semibold">{t('learn.s2.message')}</p>}
      <StepNav step={2} canNext={distinct.length >= 3} />
    </>
  )
}

function StepThree() {
  const { t } = useTranslation()
  const lang = useLang()
  const [share, setShare] = useState<number | null>(null)
  const [k, setK] = useState(13)
  const [earned, setEarned] = useState(() => localStorage.getItem(BADGE_KEY) === '1')
  const roll = () => {
    let hits = 0
    for (let i = 0; i < 1000; i++) if (Math.floor(Math.random() * 1_000_000) % 19 === 0) hits++
    setShare(hits / 1000)
  }
  const finish = () => {
    localStorage.setItem(BADGE_KEY, '1')
    setEarned(true)
  }
  return (
    <>
      <p className="mb-4">{t('learn.s3.intro')}</p>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <button type="button" onClick={roll} className="rounded-full bg-teal px-4 py-2 text-sm font-bold text-navy">
            {t('learn.s3.roll')}
          </button>
          {share !== null && (
            <>
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                <div className="h-full bg-gold" style={{ width: `${share * 100 * 5}%` }} />
              </div>
              <p className="mt-2 text-sm" aria-live="polite">
                {t('learn.s3.share', { share: fmt(share * 100, lang, 2) })}
              </p>
            </>
          )}
        </Card>
        <Card>
          <label className="block text-sm">
            {t('learn.s3.researchers', { k })}
            <input type="range" min={1} max={40} value={k} onChange={(e) => setK(Number(e.target.value))} className="mt-2 w-full accent-gold" />
          </label>
          <p className="mt-2 text-lg font-bold text-gold">{t('learn.s3.chanceAny', { p: fmt((1 - (18 / 19) ** k) * 100, lang, 1) })}</p>
        </Card>
      </div>
      <p className="mt-4 rounded-xl border border-teal/40 bg-teal/10 p-3 font-semibold">{t('learn.s3.message')}</p>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <a href={href('learn/2')} className="rounded-full border border-white/15 px-4 py-2 text-sm hover:border-teal">
          {t('common.back')}
        </a>
        {earned ? (
          <p data-testid="badge" className="flex items-center gap-2 font-semibold text-gold">
            <span aria-hidden="true" className="logo grid size-8 place-items-center rounded-full text-navy">
              ★
            </span>
            {t('learn.badge')} — {t('learn.badgeEarned')}{' '}
            <a href={href('claims')} className="underline">
              {t('nav.claims')}
            </a>
          </p>
        ) : (
          <button type="button" data-testid="learn-finish" onClick={finish} className="rounded-full bg-gradient-to-r from-gold to-[#f3c873] px-5 py-2 text-sm font-bold text-navy">
            {t('learn.finish')}
          </button>
        )}
      </div>
    </>
  )
}

export function Learn({ step }: { step: number }) {
  const { t } = useTranslation()
  const corpus = useCorpus()
  const s = step >= 1 && step <= 3 ? step : 1
  return (
    <div>
      <PageHeader title={t('learn.title')} />
      <ol className="mb-6 grid grid-cols-3 gap-2" aria-label={t('learn.step', { n: s })}>
        {[1, 2, 3].map((n) => (
          <li key={n} aria-current={n === s ? 'step' : undefined} className={`rounded-xl border p-2 text-xs ${n === s ? 'border-gold' : n < s ? 'border-teal/50' : 'border-white/10'}`}>
            <b className="block text-sm">{t(`learn.s${n}.title`)}</b>
            <span className="text-muted">{t('learn.step', { n })}</span>
          </li>
        ))}
      </ol>
      {s === 3 ? (
        <StepThree />
      ) : corpus.status === 'loading' ? (
        <Loading />
      ) : corpus.status === 'error' ? (
        <ErrorNote error={corpus.error} />
      ) : s === 1 ? (
        <StepOne corpus={corpus.data} />
      ) : (
        <StepTwo corpus={corpus.data} />
      )}
    </div>
  )
}
