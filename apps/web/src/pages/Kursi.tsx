import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import kursi from '../../../../data/curated/ayat_kursi.json'
import { Card, ErrorNote, Loading, PageHeader } from '../components/ui'
import type { Corpus } from '../engine'
import { useCorpus } from '../lib/data'
import { loc, useLang } from '../lib/format'

const COLORS = ['#2EC4B6', '#E8B04B', '#FF6B8B', '#9B8CFF']

function depthOf(n: number) {
  return Math.min(n - 1, 9 - n)
}

function Ring({ corpus }: { corpus: Corpus }) {
  const { t } = useTranslation()
  const lang = useLang()
  const [active, setActive] = useState<number | null>(null)
  const ayah = corpus.ayahs.find((a) => a.surah === kursi.surah && a.ayah === kursi.ayah)!
  const tokens = ayah.text.split(' ')
  const sentences = kursi.starts.map((s, i) => tokens.slice(s, kursi.starts[i + 1] ?? tokens.length).join(' '))
  const pairOf = (n: number) => (n === 5 ? 5 : 10 - n)
  const themeOf = (n: number) => (n === 5 ? kursi.center.theme : kursi.pairs.find((p) => p.a === n || p.b === n)!.theme)
  const isLit = (n: number) => active !== null && (n === active || n === pairOf(active))
  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
      <svg viewBox="-100 -100 200 200" className="mx-auto w-full max-w-xs" role="img" aria-label={t('kursi.title')}>
        {[4, 3, 2, 1].map((d) => (
          <circle
            key={d}
            r={18 + d * 19}
            fill="none"
            stroke={COLORS[4 - d]}
            strokeWidth={active !== null && depthOf(active) === 4 - d ? 9 : 5}
            strokeOpacity={active === null || depthOf(active) === 4 - d ? 0.9 : 0.25}
          />
        ))}
        <circle r={16} fill="var(--color-gold)" fillOpacity={active === 5 || active === null ? 0.9 : 0.3} />
        <text y={5} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--color-navy)">
          5
        </text>
      </svg>
      <ol className="space-y-2">
        {sentences.map((s, i) => {
          const n = i + 1
          const d = depthOf(n)
          const color = n === 5 ? 'var(--color-gold)' : COLORS[d]
          return (
            <li key={n} style={{ marginInlineStart: `${d * 1.25}rem` }}>
              <button
                type="button"
                onClick={() => setActive(active === n ? null : n)}
                aria-pressed={isLit(n)}
                className="w-full rounded-xl border p-3 text-start transition"
                style={{ borderColor: isLit(n) ? color : 'rgb(255 255 255 / 0.1)', background: isLit(n) ? 'rgb(255 255 255 / 0.06)' : undefined }}
              >
                <span className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold" style={{ color }}>
                    {n === 5 ? `${t('kursi.center')} · 5` : `${n} ↔ ${pairOf(n)}`}
                  </span>
                  <span className="text-muted">{loc(themeOf(n), lang)}</span>
                </span>
                <span lang="ar" dir="rtl" className="mt-1 block font-arabic text-xl leading-loose">
                  {s}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export function Kursi() {
  const { t } = useTranslation()
  const corpus = useCorpus()
  return (
    <div>
      <PageHeader title={t('kursi.title')} lead={t('kursi.lead')} />
      <Card className="mb-5">
        <blockquote lang="en" className="border-s-4 border-gold/60 ps-4 text-sm italic">
          “{kursi.quote}”
        </blockquote>
        <p className="mt-2 text-xs text-muted">
          — {t('sources.ART')}. {t('kursi.segmentation')} {t('common.externalCheck')}
        </p>
      </Card>
      {corpus.status === 'loading' ? <Loading /> : corpus.status === 'error' ? <ErrorNote error={corpus.error} /> : <Ring corpus={corpus.data} />}
    </div>
  )
}
