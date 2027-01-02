import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LANGUAGES } from '../i18n'
import { href, useRoute } from '../lib/router'
import { ProgressBackup } from './ProgressBackup'

const NAV = ['learn', 'rasa', 'hafazan', 'kosa', 'claims', 'cerap', 'ask', 'discover', 'scan', 'signs', 'lab', 'kursi', 'tawafuq', 'timeline'] as const

export function Layout({ children }: { children: ReactNode }) {
  const { t, i18n } = useTranslation()
  const route = useRoute()
  const current = route.path[0] ?? ''
  return (
    <div className="min-h-screen bg-navy text-parchment pattern-bg">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:rounded focus:bg-gold focus:px-3 focus:py-1 focus:text-navy">
        {t('nav.main')}
      </a>
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-5 sm:px-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <a href={href('')} className="flex items-center gap-3 font-extrabold">
            <span aria-hidden="true" className="logo grid size-9 place-items-center rounded-xl font-arabic text-xl text-navy">
              ق
            </span>
            <span>{t('app.name')}</span>
          </a>
          <nav aria-label={t('nav.language')} className="flex flex-wrap gap-2">
            {LANGUAGES.map((lng) => (
              <button
                key={lng}
                type="button"
                lang={lng}
                aria-pressed={i18n.resolvedLanguage === lng}
                onClick={() => void i18n.changeLanguage(lng)}
                className="rounded-full border border-white/15 px-3 py-1.5 text-sm font-semibold transition hover:border-teal aria-pressed:border-teal aria-pressed:bg-teal aria-pressed:text-navy"
              >
                {t(`languages.${lng}`)}
              </button>
            ))}
          </nav>
        </header>
        <nav aria-label={t('nav.main')} className="mt-4 flex gap-1 overflow-x-auto border-b border-white/10 pb-2 text-sm">
          {NAV.map((n) => (
            <a
              key={n}
              href={href(n)}
              aria-current={current === n || (n === 'claims' && current === 'claim') ? 'page' : undefined}
              className="whitespace-nowrap rounded-full px-3 py-1.5 text-muted transition hover:text-parchment aria-[current=page]:bg-white/10 aria-[current=page]:text-parchment"
            >
              {t(`nav.${n}`)}
            </a>
          ))}
        </nav>
        <main id="main" className="flex-1 py-8">
          {children}
        </main>
        <footer className="flex flex-wrap justify-between gap-2 border-t border-white/10 pt-4 text-xs text-muted">
          <span>{t('footer.nonCommercial')} {t('footer.data')}</span>
          <ProgressBackup />
          <span>{t('footer.phase')}</span>
        </footer>
      </div>
    </div>
  )
}
