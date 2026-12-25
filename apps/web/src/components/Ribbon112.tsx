import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { letterPosition, skeletonLetters, type Corpus } from '../engine'

/** Surah 112 as a ribbon of written letters; the middle letter pulses, counts on each side. */
export function Ribbon112({ corpus }: { corpus: Corpus }) {
  const { t } = useTranslation()
  const [order, setOrder] = useState<'hijaai' | 'abjad'>('hijaai')
  const words = corpus.words.filter((w) => w.surah === 112)
  const side = Math.floor((words.length - 1) / 2)
  const letters = words.flatMap((w, wi) => skeletonLetters(w.form).map((ch) => ({ ch, wi })))
  const mid = Math.floor(letters.length / 2)
  return (
    <figure>
      <figcaption className="mb-2 text-sm text-muted">{t('ribbon.title')}</figcaption>
      <div dir="rtl" lang="ar" className="flex flex-wrap gap-1" aria-label={t('ribbon.around', { before: mid, after: letters.length - mid - 1 })}>
        {letters.map((l, i) => {
          const zone = l.wi < side ? 'bg-teal/20' : l.wi > side ? 'bg-gold/20' : 'bg-rose/25'
          return (
            <span
              key={i}
              className={`grid size-7 place-items-center rounded font-arabic text-lg ${zone} ${i === mid ? 'animate-pulse ring-2 ring-rose' : ''}`}
            >
              {l.ch}
            </span>
          )
        })}
      </div>
      <p className="mt-3 text-sm">{t('ribbon.around', { before: mid, after: letters.length - mid - 1 })}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span>{t('ribbon.order')}:</span>
        {(['hijaai', 'abjad'] as const).map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={order === o}
            onClick={() => setOrder(o)}
            className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold aria-pressed:border-teal aria-pressed:bg-teal aria-pressed:text-navy"
          >
            {t(`ribbon.${o}`)}
          </button>
        ))}
        <span className="font-semibold text-gold">{t('ribbon.position', { n: letterPosition('ل', order) })}</span>
      </div>
    </figure>
  )
}
