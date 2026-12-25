import { useEffect, useRef, useState } from 'react'
import { fmt, useLang } from '../lib/format'

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/** Counts smoothly to `value`; `data-value` always holds the final number (used by tests). */
export function AnimatedNumber({ value, className = '', testId }: { value: number; className?: string; testId?: string }) {
  const lang = useLang()
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  const still = reduceMotion()
  useEffect(() => {
    if (still) return
    const start = performance.now()
    const a = from.current
    let raf = 0
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / 600)
      setShown(Math.round(a + (value - a) * (1 - (1 - k) ** 3)))
      if (k < 1) raf = requestAnimationFrame(tick)
      else from.current = value
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, still])
  return (
    <span data-testid={testId} data-value={value} aria-live="polite" className={`tabular-nums ${className}`}>
      {fmt(still ? value : shown, lang)}
    </span>
  )
}
