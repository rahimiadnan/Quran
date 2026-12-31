import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import dictFile from '../../../../data/curated/ask_dictionary.json'
import { isArabic, lemmaIndex, lemmaKey, search, type DictEntry } from '../ask/search'
import { Card, CardTitle, Segmented, Toggle } from '../components/ui'
import type { Corpus } from '../engine'
import { normalize } from '../engine/text'
import { fmt, loc, useLang, type Lang } from '../lib/format'
import { href } from '../lib/router'
import { ArcMap, type ArcLink, type ArcNode } from './ArcMap'
import { allRoots, bridges, coMentions, findRoot, lemmaTable, nameNodes, overview, PRESET_ROOTS, REVELATION_ORDER, REVELATION_RANK, rootTree, STAR_TABS, type LemmaRow, type StarTab } from './analysis'

const DICT = (dictFile as unknown as { entries: DictEntry[] }).entries
const DICT_BY_LEMMA = new Map(DICT.map((e) => [lemmaKey(e.lemma), e]))

function gloss(lemma: string, lang: Lang): string | undefined {
  const e = DICT_BY_LEMMA.get(lemmaKey(lemma))
  return e ? (lang === 'ms' ? e.ms[0] : e.en[0]) : undefined
}

const askHref = (lemma: string) => href('ask', { l: lemma })
const spaced = (root: string) => [...root].join(' ')
const typeColor = (type: string) => (type === 'meccan' ? 'var(--color-gold)' : 'var(--color-teal)')

// ---------- Tinjauan (overview) ----------

export function OverviewView({ corpus }: { corpus: Corpus }) {
  const { t } = useTranslation()
  const lang = useLang()
  const o = overview(corpus)
  const [order, setOrder] = useState<'revelation' | 'mushaf'>('revelation')
  const seq = order === 'revelation' ? REVELATION_ORDER : corpus.surahs.map((s) => s.id)
  const max = Math.max(...o.wordsPerSurah)
  const big = [
    ['surahs', o.surahs],
    ['ayahs', o.ayahs],
    ['words', o.words],
    ['letters', o.letters],
  ] as const
  const small = [
    ['lemmas', o.lemmas],
    ['roots', o.roots],
    ['hapax', o.hapax],
    ['allah', o.allah],
    ['makki', o.makki],
    ['madani', o.madani],
  ] as const
  const first = corpus.surahs[REVELATION_ORDER[0] - 1]
  const last = corpus.surahs[REVELATION_ORDER[113] - 1]
  return (
    <div className="space-y-5">
      <Card>
        <dl className="grid grid-cols-2 gap-4 text-center sm:grid-cols-4">
          {big.map(([k, v]) => (
            <div key={k}>
              <dd className="text-3xl font-extrabold text-gold sm:text-4xl" data-testid={`ov-${k}`}>
                {fmt(v, lang)}
              </dd>
              <dt className="mt-1 text-xs uppercase tracking-widest text-muted">{t(`cerap.ov.${k}`)}</dt>
            </div>
          ))}
        </dl>
        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {small.map(([k, v]) => (
            <div key={k} className="rounded-xl border border-white/10 bg-white/5 p-3">
              <dd className="text-2xl font-bold" data-testid={`ov-${k}`}>
                {fmt(v, lang)}
              </dd>
              <dt className="text-xs text-muted">{t(`cerap.ov.${k}`)}</dt>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-muted">{t('cerap.ov.note')}</p>
      </Card>
      <Card>
        <CardTitle>{t('cerap.sky.title')}</CardTitle>
        <Segmented
          label={t('cerap.sky.order')}
          value={order}
          options={[
            { value: 'revelation', label: t('cerap.sky.revelation') },
            { value: 'mushaf', label: t('cerap.sky.mushaf') },
          ]}
          onChange={setOrder}
        />
        <div className="mt-3 flex h-40 items-end gap-px" data-testid="skyline" aria-hidden="true">
          {seq.map((id, k) => {
            const s = corpus.surahs[id - 1]
            return (
              <div
                key={id}
                title={`${k + 1}. ${s.nameTranslit} (${id}) · ${fmt(o.wordsPerSurah[id], lang)}`}
                className="flex-1 rounded-t-sm"
                style={{ height: `${Math.max(1.5, (o.wordsPerSurah[id] / max) * 100)}%`, background: typeColor(s.type), opacity: 0.85 }}
              />
            )
          })}
        </div>
        <p className="mt-2 flex flex-wrap gap-x-4 text-xs text-muted">
          <span>
            <span className="text-gold">■</span> {t('cerap.ov.makki')}
          </span>
          <span>
            <span className="text-teal">■</span> {t('cerap.ov.madani')}
          </span>
          {order === 'revelation' && (
            <span>
              {t('cerap.sky.firstLast', { first: `${first.nameTranslit} (${first.id})`, last: `${last.nameTranslit} (${last.id})` })}
            </span>
          )}
        </p>
        <p className="mt-3 text-sm">{t('cerap.sky.perVerse', { makki: fmt(o.wordsPerVerse.makki, lang, 1), madani: fmt(o.wordsPerVerse.madani, lang, 1) })}</p>
        <p className="mt-2 text-xs text-muted">{t('cerap.sky.source')}</p>
        <a href={href('discover', { m: 'letters' })} className="mt-3 inline-block text-sm text-teal underline">
          {t('cerap.sky.muqattaat')}
        </a>
      </Card>
    </div>
  )
}

// ---------- Mu'jam (living dictionary) ----------

function Heatmap({ corpus, row }: { corpus: Corpus; row: LemmaRow }) {
  const { t } = useTranslation()
  const lang = useLang()
  const max = Math.max(...row.perSurah)
  let top = 0
  row.perSurah.forEach((n, i) => n > row.perSurah[top] && (top = i))
  return (
    <div>
      <p className="mb-2 text-sm">
        <span lang="ar" dir="rtl" className="font-arabic text-2xl text-gold">
          {row.lemma}
        </span>{' '}
        · {t('cerap.dict.spread', { count: fmt(row.count, lang), surahs: row.surahs, top: `${corpus.surahs[top].nameTranslit} (${top + 1})`, n: row.perSurah[top] })}
      </p>
      <div className="grid grid-cols-[repeat(19,minmax(0,1fr))] gap-0.5" data-testid="heatmap" aria-hidden="true">
        {[...row.perSurah].map((n, i) => (
          <div
            key={i}
            title={`${i + 1}. ${corpus.surahs[i].nameTranslit}: ${n}`}
            className="aspect-square rounded-sm"
            style={{ background: n ? `rgb(232 176 75 / ${0.2 + 0.8 * Math.sqrt(n / max)})` : 'rgb(255 255 255 / 0.06)' }}
          />
        ))}
      </div>
      <p className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-muted">
        <span>{t('cerap.dict.heatHelp')}</span>
        <a href={askHref(row.lemma)} className="text-teal underline">
          {t('cerap.dict.inAsk')}
        </a>
      </p>
    </div>
  )
}

const PAGE = 50

export function DictionaryView({ corpus }: { corpus: Corpus }) {
  const { t } = useTranslation()
  const lang = useLang()
  const table = lemmaTable(corpus)
  const [mode, setMode] = useState<'frequent' | 'rare'>('frequent')
  const [rootOnly, setRootOnly] = useState(true)
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const [selected, setSelected] = useState<string | null>(null)
  const rows = useMemo(() => {
    let rs = mode === 'rare' ? table.filter((r) => r.count === 1).sort((a, b) => a.first.localeCompare(b.first, 'en', { numeric: true })) : table
    if (mode === 'frequent' && rootOnly) rs = rs.filter((r) => r.root)
    const q = query.trim()
    if (!q) return rs
    if (isArabic(q)) {
      const n = normalize(q).replace(/\s+/g, '')
      return rs.filter((r) => normalize(r.lemma).includes(n) || r.root === n)
    }
    const hits = new Set(search(DICT, lemmaIndex(corpus), q).map((h) => lemmaKey(h.lemma)))
    return rs.filter((r) => hits.has(lemmaKey(r.lemma)))
  }, [table, mode, rootOnly, query, corpus])
  const current = rows.find((r) => r.lemma === selected) ?? rows[0]
  const top = table[0].count
  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-0 flex-1 text-sm">
            <span className="sr-only">{t('cerap.dict.search')}</span>
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setLimit(PAGE)
              }}
              placeholder={t('cerap.dict.search')}
              data-testid="dict-search"
              className="w-full rounded-xl border border-white/15 bg-navy px-3 py-2"
            />
          </label>
          <Segmented
            label={t('cerap.dict.mode')}
            value={mode}
            options={[
              { value: 'frequent', label: t('cerap.dict.frequent') },
              { value: 'rare', label: t('cerap.dict.rare') },
            ]}
            onChange={(m) => {
              setMode(m)
              setLimit(PAGE)
              setSelected(null)
            }}
          />
        </div>
        {mode === 'frequent' && <Toggle label={t('cerap.dict.rootOnly')} checked={rootOnly} onChange={setRootOnly} />}
        <p className="text-xs text-muted">{mode === 'rare' ? t('cerap.dict.rareHelp') : t('cerap.dict.rootOnlyHelp')}</p>
      </Card>
      {current && (
        <Card>
          <Heatmap corpus={corpus} row={current} />
        </Card>
      )}
      <p className="text-sm text-muted" aria-live="polite">
        {t('cerap.dict.count', { n: fmt(rows.length, lang) })}
      </p>
      <ol className="divide-y divide-white/5" data-testid="dict-list">
        {rows.slice(0, limit).map((r, i) => {
          const g = gloss(r.lemma, lang)
          return (
            <li key={r.lemma}>
              <button
                type="button"
                aria-pressed={current?.lemma === r.lemma}
                onClick={() => setSelected(r.lemma)}
                className="grid w-full grid-cols-[2.5rem_1fr_auto] items-center gap-3 py-2 text-start hover:bg-white/5 aria-pressed:bg-gold/10"
              >
                <span className="text-xs text-muted">{mode === 'rare' ? r.first : i + 1}</span>
                <span className="flex min-w-0 flex-wrap items-baseline gap-x-3">
                  <span lang="ar" dir="rtl" className="font-arabic text-2xl text-gold">
                    {mode === 'rare' ? r.form : r.lemma}
                  </span>
                  {r.root && (
                    <span lang="ar" dir="rtl" className="font-arabic text-sm text-muted">
                      {spaced(r.root)}
                    </span>
                  )}
                  {g && <span className="text-sm">{g}</span>}
                </span>
                <span className="w-24 text-end sm:w-40">
                  <span className="block h-1.5 rounded-full bg-white/10">
                    <span className="block h-full rounded-full bg-gradient-to-r from-gold to-[#f3c873]" style={{ width: `${Math.max(2, (r.count / top) * 100)}%` }} />
                  </span>
                  <span className="font-mono text-sm">{fmt(r.count, lang)}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      {limit < rows.length && (
        <button type="button" onClick={() => setLimit(limit + PAGE * 2)} className="rounded-full border border-white/15 px-4 py-1.5 text-sm hover:border-teal">
          {t('common.showMore')} ({fmt(rows.length - limit, lang)})
        </button>
      )}
    </div>
  )
}

// ---------- Judhur (root forest) ----------

export function RootForestView({ corpus }: { corpus: Corpus }) {
  const { t } = useTranslation()
  const lang = useLang()
  const [root, setRoot] = useState('علم')
  const [text, setText] = useState('')
  const [missing, setMissing] = useState(false)
  const tree = useMemo(() => rootTree(corpus, root), [corpus, root])
  const shown = tree.branches.slice(0, 16)
  const max = Math.max(1, ...shown.map((b) => b.count))
  const C = 230
  const submit = () => {
    const r = findRoot(corpus, text)
    setMissing(!r)
    if (r) setRoot(r)
  }
  const random = () => {
    const roots = [...allRoots(corpus).entries()].filter(([, n]) => n >= 20)
    setRoot(roots[Math.floor(Math.random() * roots.length)][0])
    setMissing(false)
  }
  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('cerap.root.presets')}>
          {PRESET_ROOTS.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={root === r}
              onClick={() => {
                setRoot(r)
                setMissing(false)
              }}
              lang="ar"
              className="rounded-xl border border-white/15 px-3 py-1 font-arabic text-xl hover:border-teal aria-pressed:border-gold aria-pressed:bg-gold/20 aria-pressed:text-gold"
            >
              {r}
            </button>
          ))}
        </div>
        <form
          className="mt-3 flex flex-wrap items-center gap-2 text-sm"
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <label className="flex items-center gap-2">
            {t('cerap.root.type')}
            <input value={text} onChange={(e) => setText(e.target.value)} dir="rtl" lang="ar" placeholder="ن ص ر" data-testid="root-input" className="w-28 rounded-lg border border-white/15 bg-navy px-2 py-1 font-arabic text-lg" />
          </label>
          <button type="submit" className="rounded-full border border-teal px-3 py-1 text-teal hover:bg-teal hover:text-navy">
            {t('cerap.root.show')}
          </button>
          <button type="button" onClick={random} className="rounded-full border border-white/15 px-3 py-1 hover:border-teal">
            {t('cerap.root.random')}
          </button>
          {missing && (
            <span role="alert" className="text-rose">
              {t('cerap.root.missing')}
            </span>
          )}
        </form>
      </Card>
      <Card>
        <svg viewBox={`0 0 ${C * 2} ${C * 2}`} className="mx-auto block w-full max-w-xl" role="group" aria-label={t('cerap.root.tree', { root: spaced(root) })} data-testid="root-tree">
          {shown.map((b, i) => {
            const angle = (i / shown.length) * Math.PI * 2 - Math.PI / 2
            const dist = shown.length > 10 && i % 2 ? 175 : 150
            const x = C + Math.cos(angle) * dist
            const y = C + Math.sin(angle) * dist
            return <line key={b.lemma} x1={C} y1={C} x2={x} y2={y} stroke="var(--color-gold)" strokeOpacity={0.3} />
          })}
          <circle cx={C} cy={C} r={52} fill="rgb(232 176 75 / 0.15)" stroke="var(--color-gold)" />
          <text x={C} y={C + 10} textAnchor="middle" fontSize={34} fill="var(--color-gold)" fontFamily="var(--font-arabic)">
            {root}
          </text>
          {shown.map((b, i) => {
            const angle = (i / shown.length) * Math.PI * 2 - Math.PI / 2
            const dist = shown.length > 10 && i % 2 ? 175 : 150
            const x = C + Math.cos(angle) * dist
            const y = C + Math.sin(angle) * dist
            const r = 16 + 20 * Math.sqrt(b.count / max)
            const g = gloss(b.lemma, lang)
            return (
              <a key={b.lemma} href={askHref(b.lemma)} aria-label={`${b.lemma} ${b.count}${g ? ` (${g})` : ''}`}>
                <title>{`${b.lemma} · ${b.count}${g ? ` · ${g}` : ''}`}</title>
                <circle cx={x} cy={y} r={r} fill="rgb(46 196 182 / 0.14)" stroke="var(--color-teal)" strokeOpacity={0.6} />
                <text x={x} y={y + 2} textAnchor="middle" fontSize={r > 26 ? 20 : 15} fill="var(--color-parchment)" fontFamily="var(--font-arabic)">
                  {b.lemma}
                </text>
                <text x={x} y={y + (r > 26 ? 18 : 15)} textAnchor="middle" fontSize={10} fill="var(--color-muted)">
                  {b.count}
                </text>
              </a>
            )
          })}
        </svg>
        <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-white/5 p-3">
            <dd lang="ar" dir="rtl" className="font-arabic text-2xl text-gold">
              {spaced(root)}
            </dd>
            <dt className="text-xs text-muted">{t('cerap.root.root')}</dt>
          </div>
          <div className="rounded-xl bg-white/5 p-3">
            <dd className="text-2xl font-bold" data-testid="root-count">
              {fmt(tree.count, lang)}
            </dd>
            <dt className="text-xs text-muted">{t('cerap.root.occurrences', { surahs: tree.surahs })}</dt>
          </div>
          <div className="rounded-xl bg-white/5 p-3">
            <dd className="text-2xl font-bold" data-testid="root-lemmas">
              {tree.branches.length}
            </dd>
            <dt className="text-xs text-muted">{t('cerap.root.lemmas')}</dt>
          </div>
        </dl>
        {tree.branches.length > shown.length && <p className="mt-2 text-xs text-muted">{t('cerap.root.more', { n: tree.branches.length - shown.length })}</p>}
        <ul className="mt-3 flex flex-wrap gap-2">
          {tree.branches.map((b) => (
            <li key={b.lemma}>
              <a href={askHref(b.lemma)} className="inline-flex items-baseline gap-1.5 rounded-full border border-white/15 px-3 py-1 hover:border-teal">
                <span lang="ar" dir="rtl" className="font-arabic text-lg">
                  {b.lemma}
                </span>
                <span className="text-xs text-muted">{fmt(b.count, lang)}×</span>
                {gloss(b.lemma, lang) && <span className="text-xs">{gloss(b.lemma, lang)}</span>}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted">{t('cerap.root.help')}</p>
      </Card>
    </div>
  )
}

// ---------- Buruj (star map) ----------

function ratioText(observed: number, expected: number, lang: Lang) {
  return `${fmt(observed, lang)} / ${fmt(expected, lang, 1)}`
}

function NamesMap({ corpus, tab }: { corpus: Corpus; tab: 'prophets' | 'names' }) {
  const { t } = useTranslation()
  const lang = useLang()
  const all = nameNodes(corpus)
  const idx = useMemo(() => {
    const ids = all.map((_, i) => i).filter((i) => tab === 'names' || all[i].entity.kind === 'prophet')
    return tab === 'names' ? ids.sort((a, b) => all[b].count - all[a].count) : ids
  }, [all, tab])
  const links = useMemo(() => coMentions(corpus, idx).filter((l) => l.observed > 0), [corpus, idx])
  const [sel, setSel] = useState<number | null>(tab === 'names' ? 0 : null)
  const pos = new Map(idx.map((g, i) => [g, i]))
  const name = (g: number) => loc(all[g].entity.label, lang)
  const nodes: ArcNode[] = idx.map((g) => ({
    label: name(g),
    value: all[g].count,
    color: all[g].entity.kind === 'allah' ? 'var(--color-gold)' : all[g].entity.kind === 'prophet' ? 'rgb(232 176 75 / 0.6)' : 'var(--color-rose)',
    title: t('cerap.star.nodeTitle', { name: name(g), count: all[g].count, surahs: all[g].surahs.size }),
  }))
  const shownLinks = tab === 'names' && sel !== null ? links.filter((l) => pos.get(l.a) === sel || pos.get(l.b) === sel) : links
  const arcs: ArcLink[] = shownLinks.map((l) => ({
    a: pos.get(l.a)!,
    b: pos.get(l.b)!,
    weight: l.observed,
    strong: l.notable,
    title: `${name(l.a)} – ${name(l.b)}: ${t('cerap.star.obsExp', { o: ratioText(l.observed, l.expected, lang) })}`,
  }))
  const selG = sel === null ? null : idx[sel]
  const partners = (selG === null ? links : links.filter((l) => l.a === selG || l.b === selG)).slice().sort((x, y) => y.observed - x.observed)
  const notable = links.filter((l) => l.notable).length
  return (
    <div className="space-y-4">
      <p className="text-sm" data-testid="star-summary">
        {t(tab === 'prophets' ? 'cerap.star.prophetsSummary' : 'cerap.star.namesSummary', { linked: links.length, notable, tested: (idx.length * (idx.length - 1)) / 2 })}
      </p>
      <ArcMap nodes={nodes} links={arcs} selected={sel} onSelect={(i) => setSel(sel === i && tab === 'prophets' ? null : i)} label={t(`cerap.star.tabs.${tab}`)} spacing={30} testid="star-map" />
      <Card>
        <CardTitle>{selG === null ? t('cerap.star.topPairs') : t('cerap.star.partners', { name: name(selG), n: partners.length })}</CardTitle>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted">
              <tr>
                <th className="py-1 text-start font-normal">{t('cerap.star.pair')}</th>
                <th className="py-1 text-end font-normal">{t('cerap.star.observed')}</th>
                <th className="py-1 text-end font-normal">{t('cerap.star.expected')}</th>
                <th className="py-1 text-end font-normal">
                  <span className="sr-only">{t('cerap.star.notable')}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {partners.slice(0, 15).map((l) => (
                <tr key={`${l.a}-${l.b}`}>
                  <td className="py-1 pe-2">
                    {name(l.a)} – {name(l.b)}
                  </td>
                  <td className="py-1 text-end font-mono">{l.observed}</td>
                  <td className="py-1 text-end font-mono text-muted">{fmt(l.expected, lang, 1)}</td>
                  <td className={`py-1 ps-2 text-end text-xs ${l.notable ? 'text-gold' : l.observed < l.expected ? 'text-rose' : 'text-muted'}`}>
                    {l.notable ? t('cerap.star.above') : l.observed < l.expected ? t('cerap.star.below') : t('cerap.star.chance')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted">{t('cerap.star.coHelp')}</p>
      </Card>
    </div>
  )
}

function BridgesMap({ corpus, tab }: { corpus: Corpus; tab: 'bridges' | 'chrono' }) {
  const { t } = useTranslation()
  const lang = useLang()
  const b = bridges(corpus)
  const o = overview(corpus)
  const [all, setAll] = useState(false)
  const [sel, setSel] = useState<number | null>(null)
  const seq = tab === 'chrono' ? REVELATION_ORDER : corpus.surahs.map((s) => s.id)
  const pos = (s: number) => (tab === 'chrono' ? REVELATION_RANK[s] - 1 : s - 1)
  const nodes: ArcNode[] = seq.map((id) => {
    const s = corpus.surahs[id - 1]
    return { label: String(id), value: o.wordsPerSurah[id], color: typeColor(s.type), title: t('cerap.star.surahTitle', { n: id, name: s.nameTranslit, words: o.wordsPerSurah[id], bridges: b.degree[id] }) }
  })
  const list = b.list.filter((br) => all || br.lemmas.length >= 2)
  const arcs: ArcLink[] = list.map((br) => ({
    a: pos(br.a),
    b: pos(br.b),
    weight: br.lemmas.length,
    strong: br.lemmas.length >= 3 && br.lemmas.length > 2 * br.expected,
    title: `${br.a} – ${br.b}: ${br.lemmas.join(' · ')} (${t('cerap.star.obsExp', { o: ratioText(br.lemmas.length, br.expected, lang) })})`,
  }))
  const selS = sel === null ? null : seq[sel]
  const rows = (selS === null ? b.list : b.list.filter((br) => br.a === selS || br.b === selS)).slice(0, 15)
  const near = b.closeness(1, tab === 'chrono' ? 'revelation' : 'mushaf')
  const other = b.closeness(1, tab === 'chrono' ? 'mushaf' : 'revelation')
  return (
    <div className="space-y-4">
      <p className="text-sm" data-testid="star-summary">
        {t(tab === 'chrono' ? 'cerap.star.chronoSummary' : 'cerap.star.bridgesSummary', {
          total: b.total,
          o: near.observed,
          e: fmt(near.expected, lang, 1),
          x: fmt(near.observed / near.expected, lang, 1),
          o2: other.observed,
          e2: fmt(other.expected, lang, 1),
          x2: fmt(other.observed / other.expected, lang, 1),
        })}
      </p>
      <Toggle label={t('cerap.star.allBridges')} checked={all} onChange={setAll} />
      <ArcMap nodes={nodes} links={arcs} selected={sel} onSelect={(i) => setSel(sel === i ? null : i)} label={t(`cerap.star.tabs.${tab}`)} spacing={14} testid="star-map" />
      <Card>
        <CardTitle>{selS === null ? t('cerap.star.topBridges') : t('cerap.star.bridgesOf', { n: selS, name: corpus.surahs[selS - 1].nameTranslit })}</CardTitle>
        <ul className="divide-y divide-white/5 text-sm">
          {rows.map((br) => (
            <li key={`${br.a}-${br.b}`} className="flex flex-wrap items-baseline justify-between gap-x-3 py-1.5">
              <span>
                {br.a} {corpus.surahs[br.a - 1].nameTranslit} – {br.b} {corpus.surahs[br.b - 1].nameTranslit}
              </span>
              <span className="font-mono text-xs text-muted">{t('cerap.star.obsExp', { o: ratioText(br.lemmas.length, br.expected, lang) })}</span>
              <span lang="ar" dir="rtl" className="w-full font-arabic text-lg">
                {br.lemmas.map((l) => (
                  <a key={l} href={askHref(l)} className="me-3 hover:text-teal">
                    {l}
                  </a>
                ))}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted">{t(tab === 'chrono' ? 'cerap.star.chronoHelp' : 'cerap.star.bridgesHelp')}</p>
      </Card>
    </div>
  )
}

export function StarMapView({ corpus, tab, onTab }: { corpus: Corpus; tab: StarTab; onTab: (t: StarTab) => void }) {
  const { t } = useTranslation()
  return (
    <div className="space-y-4">
      <Segmented label={t('cerap.star.view')} value={tab} options={STAR_TABS.map((x) => ({ value: x, label: t(`cerap.star.tabs.${x}`) }))} onChange={onTab} />
      {tab === 'prophets' || tab === 'names' ? <NamesMap key={tab} corpus={corpus} tab={tab} /> : <BridgesMap key={tab} corpus={corpus} tab={tab} />}
    </div>
  )
}
