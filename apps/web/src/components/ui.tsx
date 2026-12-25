import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { Flag, Verdict } from '../engine'
import { VERDICT_STYLE } from '../lib/verdicts'

export function VerdictBadge({ verdict, large = false }: { verdict: Verdict; large?: boolean }) {
  const { t } = useTranslation()
  const s = VERDICT_STYLE[verdict]
  return (
    <span
      data-testid="verdict"
      data-verdict={verdict}
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${s.cls} ${large ? 'px-3 py-1.5 text-sm' : 'px-2 py-0.5 text-xs'}`}
    >
      <span aria-hidden="true">{s.icon}</span>
      {t(`verdict.${verdict}`)}
    </span>
  )
}

export function FlagChip({ flag, auto }: { flag: Flag; auto?: boolean }) {
  const { t } = useTranslation()
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-rose/40 bg-rose/10 px-2 py-0.5 text-xs text-rose">
      <span aria-hidden="true">⚑</span>
      {t(`flag.${flag}`)}
      {auto && <span className="opacity-70">({t('flag.auto')})</span>}
    </span>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur ${className}`}>{children}</section>
}

export function CardTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
      <span aria-hidden="true" className="size-2 rounded-full bg-teal" />
      {children}
    </h2>
  )
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 py-1.5 text-sm">
      <span>{label}</span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        aria-hidden="true"
        className="relative h-6 w-11 shrink-0 rounded-full bg-white/15 transition peer-checked:bg-teal peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-gold after:absolute after:start-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-parchment after:transition peer-checked:after:translate-x-5 rtl:peer-checked:after:-translate-x-5"
      />
    </label>
  )
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <fieldset className="py-1.5">
      <legend className="mb-1.5 text-sm">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold transition hover:border-teal aria-pressed:border-teal aria-pressed:bg-teal aria-pressed:text-navy"
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export function Loading() {
  const { t } = useTranslation()
  return (
    <p role="status" className="animate-pulse py-10 text-center text-muted">
      {t('common.loading')}
    </p>
  )
}

export function ErrorNote({ error }: { error: string }) {
  const { t } = useTranslation()
  return (
    <p role="alert" className="py-10 text-center text-rose">
      {t('common.error')} <span className="block text-xs opacity-70">{error}</span>
    </p>
  )
}

export function PageHeader({ title, lead }: { title: string; lead?: string }) {
  return (
    <header className="mb-6">
      <h1 className="text-gradient text-3xl font-extrabold leading-tight sm:text-4xl">{title}</h1>
      {lead && <p className="mt-2 max-w-3xl text-muted">{lead}</p>}
    </header>
  )
}
