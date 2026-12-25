import { useTranslation } from 'react-i18next'
import { fmt, useLang } from '../lib/format'

/** A beam that tips toward the heavier side; level when both counts are equal. */
export function BalanceScale({ left, right, leftLabel, rightLabel }: { left: number; right: number; leftLabel: string; rightLabel: string }) {
  const { t } = useTranslation()
  const lang = useLang()
  const diff = (right - left) / Math.max(1, left, right)
  const angle = Math.max(-18, Math.min(18, diff * 30))
  const level = left === right
  return (
    <figure aria-label={`${t('balance.title')}: ${leftLabel} ${left}, ${rightLabel} ${right}`}>
      <svg viewBox="0 0 240 130" className="mx-auto w-full max-w-sm" aria-hidden="true">
        <polygon points="120,40 105,120 135,120" fill="rgb(255 255 255 / 0.12)" />
        <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: '120px 40px', transition: 'transform 0.6s ease' }}>
          <rect x="20" y="37" width="200" height="6" rx="3" fill={level ? 'var(--color-teal)' : 'var(--color-gold)'} />
          <line x1="35" y1="43" x2="35" y2="70" stroke="rgb(255 255 255 / 0.4)" />
          <line x1="205" y1="43" x2="205" y2="70" stroke="rgb(255 255 255 / 0.4)" />
          <rect x="5" y="70" width="60" height="26" rx="8" fill="rgb(46 196 182 / 0.25)" />
          <rect x="175" y="70" width="60" height="26" rx="8" fill="rgb(232 176 75 / 0.25)" />
          <text x="35" y="88" textAnchor="middle" fill="var(--color-parchment)" fontSize="13" fontWeight="700">
            {fmt(left, lang)}
          </text>
          <text x="205" y="88" textAnchor="middle" fill="var(--color-parchment)" fontSize="13" fontWeight="700">
            {fmt(right, lang)}
          </text>
        </g>
        <circle cx="120" cy="40" r="5" fill="var(--color-parchment)" />
      </svg>
      <figcaption className="mt-1 flex justify-between text-sm" dir="ltr">
        <span className="font-arabic text-lg">{leftLabel}</span>
        <span className="font-arabic text-lg">{rightLabel}</span>
      </figcaption>
    </figure>
  )
}
