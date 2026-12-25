// Tawafuq alignment statistics (generalises spike/tawafuq.py), deterministic via a seeded RNG.
//
// Geometry: x is measured from each page's right edge (0..1). Facing pages are (1|2), (3|4), …;
// the two sides of one leaf are (2|3), (4|5), …. In a closed book a fixed physical point lies at the
// same x on pages of the same parity and at the mirrored x (1 − x) on pages of opposite parity.
// apps/web/src/tawafuq/align.ts implements the same rules for the browser.

export const NEEDLE_DEPTH = 6

export function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function groupBy(points, key) {
  const m = new Map()
  for (const p of points) {
    const k = key(p)
    if (!m.has(k)) m.set(k, [])
    m.get(k).push(p)
  }
  return m
}

/** Position of `q` as seen from `p`'s page in a closed book. */
export const projected = (p, q) => ((p.page - q.page) % 2 === 0 ? q.x : 1 - q.x)

export const ALIGN = {
  /** Same page, different line, similar x. */
  vertical: (p, q, tol) => q.page === p.page && q.line !== p.line && Math.abs(q.x - p.x) < tol,
  /** Opposite page of the open spread, same line, mirrored x. */
  facing: (p, q, tol) =>
    q.page !== p.page && Math.ceil(q.page / 2) === Math.ceil(p.page / 2) && q.line === p.line && Math.abs(projected(p, q) - p.x) < tol,
  /** Other side of the same leaf, same line, mirrored x. */
  backToBack: (p, q, tol) =>
    q.page !== p.page && Math.floor(q.page / 2) === Math.floor(p.page / 2) && q.line === p.line && Math.abs(projected(p, q) - p.x) < tol,
  /** Any of the previous or next NEEDLE_DEPTH pages, same line, same physical position. */
  needle: (p, q, tol) =>
    q.page !== p.page && Math.abs(q.page - p.page) <= NEEDLE_DEPTH && q.line === p.line && Math.abs(projected(p, q) - p.x) < tol,
}

export const TYPES = Object.keys(ALIGN)

function hasPartner(p, byPage, tol, types) {
  for (let d = -NEEDLE_DEPTH; d <= NEEDLE_DEPTH; d++) {
    const ps = byPage.get(p.page + d)
    if (ps && ps.some((q) => q !== p && types.some((t) => ALIGN[t](p, q, tol)))) return true
  }
  return false
}

/** Share of points that have at least one partner under the given alignment rule. */
export function share(points, tol, type) {
  if (!points.length) return 0
  const byPage = groupBy(points, (p) => p.page)
  return points.filter((p) => hasPartner(p, byPage, tol, [type])).length / points.length
}

export const verticalShare = (points, tol) => share(points, tol, 'vertical')
export const facingShare = (points, tol) => share(points, tol, 'facing')

/** Observed share vs. the share for the same number of random words on the same pages. */
export function baseline(points, allByPage, tol, fn, trials, seed) {
  const rnd = mulberry32(seed)
  const perPage = groupBy(points, (p) => p.page)
  const values = []
  for (let t = 0; t < trials; t++) {
    const sample = []
    for (const [page, ps] of perPage) {
      const pool = allByPage.get(page).slice()
      for (let i = 0; i < ps.length; i++) {
        const j = i + Math.floor(rnd() * (pool.length - i))
        ;[pool[i], pool[j]] = [pool[j], pool[i]]
        sample.push(pool[i])
      }
    }
    values.push(fn(sample, tol))
  }
  values.sort((a, b) => a - b)
  return {
    observed: fn(points, tol),
    mean: values.reduce((s, v) => s + v, 0) / values.length,
    low: values[Math.floor(0.025 * trials)],
    high: values[Math.floor(0.975 * trials) - 1],
  }
}

/** Per page (index = page − 1): [points, points with a partner under any rule]. */
export function pageDensity(points, tol, pages) {
  const byPage = groupBy(points, (p) => p.page)
  const out = Array.from({ length: pages }, () => [0, 0])
  for (const p of points) {
    out[p.page - 1][0]++
    if (hasPartner(p, byPage, tol, TYPES)) out[p.page - 1][1]++
  }
  return out
}
