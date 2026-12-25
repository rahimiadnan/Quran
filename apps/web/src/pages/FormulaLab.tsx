import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardTitle, ErrorNote, Loading, PageHeader } from '../components/ui'
import { gravity, matchingSignificantDigits, type Corpus } from '../engine'
import { lnDigits, q114Digits } from '../engine/formulas'
import { useCorpus } from '../lib/data'
import { fmt, fmtSci, useLang } from '../lib/format'

const G_REFERENCE = 6.67408e-11
const G_CLAIMED_DIGITS = 16

function Slider({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <label className="block py-2 text-sm">
      <span className="flex justify-between gap-2">
        <span>{label}</span>
        <span className="font-mono text-gold" dir="ltr">
          {value}
        </span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full accent-gold" />
    </label>
  )
}

function Lab({ corpus }: { corpus: Corpus }) {
  const { t } = useTranslation()
  const lang = useLang()
  const [exponent, setExponent] = useState(28)
  const [surah2, setSurah2] = useState(286)
  const [qc, setQc] = useState(70.45657)
  const g = useMemo(() => {
    const surahs = corpus.surahs.map((s) => (s.id === 2 ? { ...s, ayahCount: surah2 } : s))
    return gravity(corpus, { exponent, lnQ114: lnDigits(q114Digits({ ...corpus, surahs })) })
  }, [corpus, exponent, surah2])
  const digits = matchingSignificantDigits(g, G_REFERENCE)
  const c = qc * Math.log(qc)
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardTitle>{t('lab.gTitle')}</CardTitle>
        <p className="mb-3 font-mono text-sm text-muted" dir="ltr">
          G = [ln(ln 28) · √(ln q₃₃₃₆₆₇ / ln q₁₁₄)]^{exponent}
        </p>
        <Slider label={t('lab.exponent')} value={exponent} min={25} max={31} step={1} onChange={setExponent} />
        <Slider label={t('lab.surah2')} value={surah2} min={280} max={292} step={1} onChange={setSurah2} />
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted">{t('lab.result')}</dt>
          <dd className="font-mono text-lg text-gold" dir="ltr" data-testid="lab-g">
            {fmtSci(g)}
          </dd>
          <dt className="text-muted">{t('lab.reference')}</dt>
          <dd className="font-mono" dir="ltr">
            {fmtSci(G_REFERENCE)}
          </dd>
        </dl>
        <p className={`mt-3 font-semibold ${digits >= 3 ? 'text-teal' : 'text-rose'}`}>{t('lab.sigfigs', { n: digits, claimed: G_CLAIMED_DIGITS })}</p>
      </Card>
      <Card>
        <CardTitle>{t('lab.cTitle')}</CardTitle>
        <Slider label={t('lab.qc')} value={qc} min={70.4} max={70.5} step={0.00001} onChange={setQc} />
        <p className="mt-3 text-lg font-semibold">{t('lab.cResult', { v: fmt(c, lang, 6) })}</p>
        <p className="mt-3 text-sm text-muted">{t('lab.cNote')}</p>
      </Card>
    </div>
  )
}

export function FormulaLab() {
  const { t } = useTranslation()
  const corpus = useCorpus()
  return (
    <div>
      <PageHeader title={t('lab.title')} lead={t('lab.lead')} />
      {corpus.status === 'loading' ? <Loading /> : corpus.status === 'error' ? <ErrorNote error={corpus.error} /> : <Lab corpus={corpus.data} />}
    </div>
  )
}
