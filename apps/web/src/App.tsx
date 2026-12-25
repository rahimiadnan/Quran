import { useTranslation } from 'react-i18next'
import { LANGUAGES } from './i18n'

const ENTRIES = ['verify', 'map', 'ask'] as const

export default function App() {
  const { t, i18n } = useTranslation()

  return (
    <div className="min-h-screen bg-navy text-parchment pattern-bg">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-5 py-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 font-extrabold">
            <span aria-hidden="true" className="logo grid size-9 place-items-center rounded-xl text-navy font-arabic text-xl">
              ق
            </span>
            <span>{t('app.name')}</span>
          </div>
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

        <main className="flex flex-1 flex-col justify-center py-16">
          <h1 className="text-gradient text-4xl font-extrabold leading-tight sm:text-6xl">{t('home.title')}</h1>
          <p className="mt-3 max-w-2xl text-lg text-muted">{t('app.tagline')}</p>
          <p className="mt-2 max-w-2xl text-muted">{t('home.lead')}</p>

          <ul className="mt-10 grid gap-4 sm:grid-cols-3">
            {ENTRIES.map((key) => (
              <li key={key} className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-bold text-gold">{t(`home.entries.${key}.title`)}</h2>
                  <span className="rounded-full border border-rose/50 bg-rose/15 px-2 py-0.5 text-xs text-rose">
                    {t('home.comingSoon')}
                  </span>
                </div>
                <p className="mt-2 text-sm text-muted">{t(`home.entries.${key}.desc`)}</p>
              </li>
            ))}
          </ul>
        </main>

        <footer className="flex flex-wrap justify-between gap-2 border-t border-white/10 pt-4 text-xs text-muted">
          <span>{t('footer.nonCommercial')}</span>
          <span>{t('footer.phase')}</span>
        </footer>
      </div>
    </div>
  )
}
