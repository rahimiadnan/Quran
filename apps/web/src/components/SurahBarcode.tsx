import { useTranslation } from 'react-i18next'
import type { Occurrence } from '../engine'

/** 114 bars, one per surah; height shows how many counted words fall in that surah. */
export function SurahBarcode({ occurrences }: { occurrences: Occurrence[] }) {
  const { t } = useTranslation()
  const counts = Array.from({ length: 114 }, () => 0)
  for (const o of occurrences) if (o.included) counts[o.surah - 1]++
  const max = Math.max(1, ...counts)
  return (
    <figure>
      <figcaption className="mb-2 text-sm text-muted">{t('barcode.title')}</figcaption>
      <svg viewBox="0 0 114 40" preserveAspectRatio="none" className="h-12 w-full" role="img" aria-label={t('barcode.aria')}>
        <defs>
          <linearGradient id="bar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--color-gold)" />
            <stop offset="1" stopColor="var(--color-teal)" />
          </linearGradient>
        </defs>
        {counts.map((c, i) => {
          const h = c ? 6 + (34 * c) / max : 2
          return (
            <rect key={i} x={i + 0.12} y={40 - h} width={0.76} height={h} rx={0.2} fill={c ? 'url(#bar)' : 'rgb(255 255 255 / 0.1)'}>
              <title>{`${i + 1}: ${c}`}</title>
            </rect>
          )
        })}
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-muted" dir="ltr">
        <span>1</span>
        <span>57</span>
        <span>114</span>
      </div>
    </figure>
  )
}
