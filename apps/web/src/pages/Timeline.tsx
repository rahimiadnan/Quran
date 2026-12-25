import { useTranslation } from 'react-i18next'
import goldenAge from '../../../../data/curated/golden_age.json'
import { PageHeader } from '../components/ui'
import { loc, useLang } from '../lib/format'

export function Timeline() {
  const { t } = useTranslation()
  const lang = useLang()
  const people = [...goldenAge.people].sort((a, b) => a.sort - b.sort)
  return (
    <div>
      <PageHeader title={t('timeline.title')} lead={`${t('timeline.lead')} ${t('common.externalCheck')}`} />
      <ol className="relative space-y-6 border-s border-gold/40 ps-6">
        {people.map((p) => (
          <li key={p.name.en} className="relative">
            <span aria-hidden="true" className="absolute -start-[1.95rem] top-1.5 size-3 rounded-full bg-gold ring-4 ring-navy" />
            <p className="font-mono text-xs text-teal" dir="ltr">
              {p.period}
            </p>
            <h2 className="text-lg font-bold">{loc(p.name, lang)}</h2>
            <ul className="mt-1 list-disc space-y-1 ps-5 text-sm text-muted">
              {p.points.map((pt, i) => (
                <li key={i}>{loc(pt, lang)}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-xs text-muted">— {t('sources.ART')}</p>
    </div>
  )
}
