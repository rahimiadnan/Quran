import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardTitle, ErrorNote, Loading, PageHeader } from '../components/ui'
import { VerseBlock } from '../components/VerseBlock'
import type { Corpus } from '../engine'
import { useCorpus } from '../lib/data'
import { loc, useLang } from '../lib/format'
import { replaceQuery, useRoute } from '../lib/router'
import { localDay } from '../lib/storage'
import { DUAS, MOODS, verseOfDay, type Mood } from '../rasa/moods'

function MoodView({ corpus, mood }: { corpus: Corpus; mood: Mood }) {
  const { t } = useTranslation()
  const lang = useLang()
  const [offset, setOffset] = useState(0)
  const ref = verseOfDay(mood, localDay(), offset)
  return (
    <div className="space-y-5">
      <Card>
        <CardTitle>
          <span aria-hidden="true">{mood.emoji}</span> {t('rasa.forYou', { mood: loc(mood.label, lang).toLowerCase() })}
        </CardTitle>
        <p className="mb-3 text-sm text-muted">{loc(mood.lead, lang)}</p>
        <div data-testid="rasa-today" data-ref={ref}>
          <VerseBlock corpus={corpus} reference={ref} />
        </div>
        <button type="button" onClick={() => setOffset((o) => o + 1)} data-testid="rasa-another" className="mt-3 rounded-full border border-teal px-4 py-1.5 text-sm font-semibold text-teal hover:bg-teal hover:text-navy">
          {t('rasa.another')}
        </button>
      </Card>
      <Card>
        <CardTitle>{t('rasa.all', { n: mood.refs.length })}</CardTitle>
        <div className="space-y-4">
          {mood.refs.map((r) => (
            <VerseBlock key={r} corpus={corpus} reference={r} />
          ))}
        </div>
      </Card>
    </div>
  )
}

function DuaView({ corpus }: { corpus: Corpus }) {
  const { t } = useTranslation()
  const lang = useLang()
  const [q, setQ] = useState('')
  const shown = DUAS.filter((d) => !q.trim() || `${d.label.ms} ${d.label.en}`.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <div className="space-y-4">
      <Card>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('rasa.searchDua')} data-testid="dua-search" className="w-full rounded-xl border border-white/15 bg-navy px-3 py-2" />
        <p className="mt-2 text-xs text-muted">{t('rasa.duaHelp', { n: DUAS.length })}</p>
      </Card>
      <ul className="space-y-4" data-testid="dua-list">
        {shown.map((d) => (
          <li key={d.ref}>
            <Card>
              <CardTitle>{loc(d.label, lang)}</CardTitle>
              <VerseBlock corpus={corpus} reference={d.ref} />
            </Card>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Rasa() {
  const { t } = useTranslation()
  const lang = useLang()
  const route = useRoute()
  const corpus = useCorpus()
  const m = route.query.get('m') ?? ''
  const mood = MOODS.find((x) => x.id === m)
  const isDua = m === 'doa'
  return (
    <div className="space-y-5">
      <PageHeader title={t('rasa.title')} lead={t('rasa.lead')} />
      <Card>
        <p className="mb-3 text-sm">{t('rasa.question')}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7" role="group" aria-label={t('rasa.question')}>
          {MOODS.map((x) => (
            <button
              key={x.id}
              type="button"
              aria-pressed={mood?.id === x.id}
              data-testid={`mood-${x.id}`}
              onClick={() => replaceQuery('rasa', { m: x.id })}
              className="flex flex-col items-center gap-1 rounded-xl border border-white/15 px-2 py-3 text-sm hover:border-teal aria-pressed:border-gold aria-pressed:bg-gold/15"
            >
              <span aria-hidden="true" className="text-2xl">
                {x.emoji}
              </span>
              {loc(x.label, lang)}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={isDua}
            data-testid="mood-doa"
            onClick={() => replaceQuery('rasa', { m: 'doa' })}
            className="flex flex-col items-center gap-1 rounded-xl border border-teal/40 px-2 py-3 text-sm hover:border-teal aria-pressed:border-gold aria-pressed:bg-gold/15"
          >
            <span aria-hidden="true" className="text-2xl">
              📿
            </span>
            {t('rasa.dua')}
          </button>
        </div>
        <p className="mt-3 text-xs text-muted">{t('rasa.note')}</p>
      </Card>
      {(mood || isDua) &&
        (corpus.status === 'loading' ? (
          <Loading />
        ) : corpus.status === 'error' ? (
          <ErrorNote error={corpus.error} />
        ) : isDua ? (
          <DuaView corpus={corpus.data} />
        ) : (
          <MoodView key={mood!.id} corpus={corpus.data} mood={mood!} />
        ))}
    </div>
  )
}
