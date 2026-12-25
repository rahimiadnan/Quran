// Copies runtime data into apps/web/public/data (git-ignored) and derives small files for the app.
// Runs before `vite dev` and `vite build` (also on Cloudflare Pages).
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { baseline, facingShare, verticalShare } from './tawafuq-stats.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const BUILD = resolve(ROOT, 'data/build')
const OUT = resolve(ROOT, 'apps/web/public/data')
const read = (p) => JSON.parse(readFileSync(p, 'utf8'))
const write = (name, obj) => writeFileSync(resolve(OUT, name), JSON.stringify(obj))

mkdirSync(OUT, { recursive: true })
for (const f of ['surah', 'ayah', 'word', 'translation_ms', 'translation_en']) copyFileSync(resolve(BUILD, `${f}.json`), resolve(OUT, `${f}.json`))

const word = read(resolve(BUILD, 'word.json'))
const layout = read(resolve(BUILD, 'layout_b.json'))
const col = (t, name) => t.columns.indexOf(name)
const W = { s: col(word, 'surah'), a: col(word, 'ayah'), w: col(word, 'word'), form: col(word, 'form'), lemma: col(word, 'lemma') }
const L = Object.fromEntries(layout.columns.map((c, i) => [c, i]))
const wordByRef = new Map(word.rows.map((r) => [`${r[W.s]}:${r[W.a]}:${r[W.w]}`, r]))
const layoutRows = layout.rows.map((r) => ({
  page: r[L.page], line: r[L.line], x: r[L.x], width: r[L.width], ref: `${r[L.surah]}:${r[L.ayah]}:${r[L.word]}`, part: r[L.part],
}))
const pages = new Set(layoutRows.map((r) => r.page))
write('meta.json', { layoutPages: pages.size })

const teaser = read(resolve(ROOT, 'data/curated/tawafuq_teaser.json'))
const wanted = new Set(teaser.spreads.flatMap((s) => s.pages))
const lemmaKey = (s) => (s ?? '').normalize('NFD')
const base = lemmaKey(teaser.baseline.lemma)
const allByPage = new Map()
const points = []
for (const r of layoutRows) {
  if (!allByPage.has(r.page)) allByPage.set(r.page, [])
  allByPage.get(r.page).push(r)
  if (r.part === 1 && lemmaKey(wordByRef.get(r.ref)?.[W.lemma]) === base) points.push(r)
}
const stats = teaser.baseline.tolerances.map((tol) => ({
  tol,
  vertical: baseline(points, allByPage, tol, verticalShare, teaser.baseline.trials, teaser.baseline.seed),
  facing: baseline(points, allByPage, tol, facingShare, teaser.baseline.trials, teaser.baseline.seed),
}))
write('tawafuq_teaser.json', {
  ...teaser,
  points: points.length,
  stats,
  words: layoutRows
    .filter((r) => wanted.has(r.page))
    .map((r) => {
      const w = wordByRef.get(r.ref)
      return [r.page, r.line, r.x, r.width, r.ref, r.part, w[W.form], w[W.lemma]]
    }),
  otherLines: layout.other_lines.rows.filter((r) => wanted.has(r[0])),
})
console.log(`copy-data: wrote ${OUT}`)
