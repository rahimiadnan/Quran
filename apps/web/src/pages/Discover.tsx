import { useTranslation } from 'react-i18next'
import { Card, ErrorNote, Loading, PageHeader } from '../components/ui'
import { AdjacentView, LettersView, PairsView, RhymeView, RingView } from '../discover/views'
import { useCorpus } from '../lib/data'
import { replaceQuery, useRoute } from '../lib/router'

const MODULES = ['pairs', 'rhyme', 'ring', 'adjacent', 'letters'] as const
type Module = (typeof MODULES)[number]

export function Discover() {
  const { t } = useTranslation()
  const route = useRoute()
  const corpus = useCorpus()
  const m = (MODULES as readonly string[]).includes(route.query.get('m') ?? '') ? (route.query.get('m') as Module) : MODULES[0]
  const sNum = Number(route.query.get('s'))
  const surah = Number.isInteger(sNum) && sNum >= 1 && sNum <= 114 ? sNum : m === 'ring' ? 12 : 55
  const set = (next: Module, s?: number) => replaceQuery('discover', s ? { m: next, s: String(s) } : { m: next })

  return (
    <div className="space-y-5">
      <PageHeader title={t('discover.title')} lead={t('discover.lead')} />
      <Card>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label={t('discover.title')}>
          {MODULES.map((x) => (
            <button
              key={x}
              type="button"
              role="tab"
              aria-selected={m === x}
              data-testid={`discover-tab-${x}`}
              onClick={() => set(x)}
              className="rounded-full border border-white/15 px-4 py-1.5 text-sm font-semibold aria-selected:border-teal aria-selected:bg-teal aria-selected:text-navy"
            >
              {t(`discover.tabs.${x}`)}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">{t('discover.caveat')}</p>
      </Card>
      {corpus.status === 'loading' ? (
        <Loading />
      ) : corpus.status === 'error' ? (
        <ErrorNote error={corpus.error} />
      ) : (
        <div role="tabpanel" aria-label={t(`discover.tabs.${m}`)}>
          {m === 'pairs' && <PairsView corpus={corpus.data} />}
          {m === 'rhyme' && <RhymeView corpus={corpus.data} surah={surah} onSurah={(s) => set('rhyme', s)} />}
          {m === 'ring' && <RingView corpus={corpus.data} surah={surah} onSurah={(s) => set('ring', s)} />}
          {m === 'adjacent' && <AdjacentView corpus={corpus.data} />}
          {m === 'letters' && <LettersView corpus={corpus.data} />}
        </div>
      )}
    </div>
  )
}
