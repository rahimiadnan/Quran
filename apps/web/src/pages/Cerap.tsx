import { useTranslation } from 'react-i18next'
import { STAR_TABS, type StarTab } from '../cerap/analysis'
import { DictionaryView, OverviewView, RootForestView, StarMapView } from '../cerap/views'
import { Card, ErrorNote, Loading, PageHeader } from '../components/ui'
import { useCorpus } from '../lib/data'
import { replaceQuery, useRoute } from '../lib/router'

const VIEWS = ['overview', 'dictionary', 'stars', 'roots'] as const
type View = (typeof VIEWS)[number]

export function Cerap() {
  const { t } = useTranslation()
  const route = useRoute()
  const corpus = useCorpus()
  const v = (VIEWS as readonly string[]).includes(route.query.get('v') ?? '') ? (route.query.get('v') as View) : 'overview'
  const tab = (STAR_TABS as readonly string[]).includes(route.query.get('t') ?? '') ? (route.query.get('t') as StarTab) : 'prophets'
  return (
    <div className="space-y-5">
      <PageHeader title={t('cerap.title')} lead={t('cerap.lead')} />
      <Card>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label={t('cerap.title')}>
          {VIEWS.map((x) => (
            <button
              key={x}
              type="button"
              role="tab"
              aria-selected={v === x}
              data-testid={`cerap-tab-${x}`}
              onClick={() => replaceQuery('cerap', { v: x })}
              className="rounded-full border border-white/15 px-4 py-1.5 text-sm font-semibold aria-selected:border-teal aria-selected:bg-teal aria-selected:text-navy"
            >
              <span lang="ar" className="me-1.5 font-arabic">
                {t(`cerap.tabsAr.${x}`)}
              </span>
              {t(`cerap.tabs.${x}`)}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">{t(`cerap.leads.${v}`)}</p>
      </Card>
      {corpus.status === 'loading' ? (
        <Loading />
      ) : corpus.status === 'error' ? (
        <ErrorNote error={corpus.error} />
      ) : (
        <div role="tabpanel" aria-label={t(`cerap.tabs.${v}`)}>
          {v === 'overview' && <OverviewView corpus={corpus.data} />}
          {v === 'dictionary' && <DictionaryView corpus={corpus.data} />}
          {v === 'stars' && <StarMapView corpus={corpus.data} tab={tab} onTab={(x) => replaceQuery('cerap', { v: 'stars', t: x })} />}
          {v === 'roots' && <RootForestView corpus={corpus.data} />}
        </div>
      )}
    </div>
  )
}
