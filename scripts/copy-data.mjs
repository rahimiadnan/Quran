// Copies runtime data into apps/web/public/data (git-ignored) and derives files for the app.
// Runs before `vite dev` and `vite build` (also on Cloudflare Pages).
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { baseline, NEEDLE_DEPTH, pageDensity, share, TYPES } from './tawafuq-stats.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const BUILD = resolve(ROOT, 'data/build')
const OUT = resolve(ROOT, 'apps/web/public/data')
const read = (p) => JSON.parse(readFileSync(p, 'utf8'))
const write = (name, obj) => writeFileSync(resolve(OUT, name), JSON.stringify(obj))

mkdirSync(OUT, { recursive: true })
for (const f of ['surah', 'ayah', 'word', 'translation_ms', 'translation_en', 'layout_b']) {
  copyFileSync(resolve(BUILD, `${f}.json`), resolve(OUT, `${f}.json`))
}

const layout = read(resolve(BUILD, 'layout_b.json'))
const L = Object.fromEntries(layout.columns.map((c, i) => [c, i]))
const pages = new Set(layout.rows.map((r) => r[L.page])).size
write('meta.json', { layoutPages: pages })

// Tawafuq map statistics: expensive, so cached by a hash of every input.
const inputs = [
  resolve(BUILD, 'word.json'),
  resolve(BUILD, 'layout_b.json'),
  resolve(ROOT, 'data/curated/tawafuq_words.json'),
  resolve(ROOT, 'data/curated/tawafuq_teaser.json'),
  resolve(ROOT, 'scripts/tawafuq-stats.mjs'),
  fileURLToPath(import.meta.url),
]
const hash = createHash('sha256')
for (const f of inputs) hash.update(readFileSync(f))
const inputsHash = hash.digest('hex')
const mapPath = resolve(OUT, 'tawafuq_map.json')
if (existsSync(mapPath) && read(mapPath).inputsHash === inputsHash) {
  console.log('copy-data: tawafuq_map.json up to date')
} else {
  const started = Date.now()
  const word = read(resolve(BUILD, 'word.json'))
  const W = Object.fromEntries(word.columns.map((c, i) => [c, i]))
  const lemmaByRef = new Map(word.rows.map((r) => [`${r[W.surah]}:${r[W.ayah]}:${r[W.word]}`, (r[W.lemma] ?? '').normalize('NFD')]))
  const cfg = read(resolve(ROOT, 'data/curated/tawafuq_words.json'))
  const teaser = read(resolve(ROOT, 'data/curated/tawafuq_teaser.json'))

  const allByPage = new Map()
  const byLemma = new Map()
  for (const r of layout.rows) {
    const p = { page: r[L.page], line: r[L.line], x: r[L.x] }
    if (!allByPage.has(p.page)) allByPage.set(p.page, [])
    allByPage.get(p.page).push(p)
    if (r[L.part] !== 1) continue
    const lemma = lemmaByRef.get(`${r[L.surah]}:${r[L.ayah]}:${r[L.word]}`)
    if (!byLemma.has(lemma)) byLemma.set(lemma, [])
    byLemma.get(lemma).push(p)
  }

  const words = cfg.words.map((w) => {
    const points = byLemma.get(w.lemma.normalize('NFD')) ?? []
    const stats = Object.fromEntries(
      cfg.tolerances.map((tol) => [
        tol,
        Object.fromEntries(TYPES.map((type) => [type, baseline(points, allByPage, tol, (pts, t) => share(pts, t, type), cfg.trials, cfg.seed)])),
      ]),
    )
    return { ...w, count: points.length, stats, density: pageDensity(points, cfg.defaultTolerance, pages) }
  })
  writeFileSync(
    mapPath,
    JSON.stringify({
      inputsHash,
      layout: 'B',
      pages,
      needleDepth: NEEDLE_DEPTH,
      tolerances: cfg.tolerances,
      defaultTolerance: cfg.defaultTolerance,
      trials: cfg.trials,
      types: TYPES,
      presets: teaser.spreads,
      words,
    }),
  )
  console.log(`copy-data: tawafuq_map.json computed in ${((Date.now() - started) / 1000).toFixed(1)}s`)
}
console.log(`copy-data: wrote ${OUT}`)
