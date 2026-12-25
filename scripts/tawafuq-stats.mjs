// Tawafuq alignment statistics (same method as spike/tawafuq.py), deterministic via a seeded RNG.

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

/** Share of points with another point on the same page, a different line, and |dx| < tol. */
export function verticalShare(points, tol) {
  let hit = 0
  for (const ps of groupBy(points, (p) => p.page).values()) {
    for (const p of ps) if (ps.some((q) => q !== p && q.line !== p.line && Math.abs(q.x - p.x) < tol)) hit++
  }
  return points.length ? hit / points.length : 0
}

/** Share of points mirrored on the facing page of the spread (pages 1|2, 3|4, …): same line, x mirrored. */
export function facingShare(points, tol) {
  let hit = 0
  for (const ps of groupBy(points, (p) => Math.ceil(p.page / 2)).values()) {
    for (const p of ps) if (ps.some((q) => q.page !== p.page && q.line === p.line && Math.abs(1 - q.x - p.x) < tol)) hit++
  }
  return points.length ? hit / points.length : 0
}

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
