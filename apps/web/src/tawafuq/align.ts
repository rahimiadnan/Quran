// Same rules as scripts/tawafuq-stats.mjs (build-time statistics). x is measured from each page's
// right edge; a fixed point of the closed book keeps x on same-parity pages and mirrors it otherwise.

export const NEEDLE_DEPTH = 6

export interface Pt {
  page: number
  line: number
  x: number
}

export type AlignType = 'vertical' | 'facing' | 'backToBack' | 'needle'
export const TYPES: AlignType[] = ['vertical', 'facing', 'backToBack', 'needle']

export const projected = (p: Pt, q: Pt) => ((p.page - q.page) % 2 === 0 ? q.x : 1 - q.x)

export const ALIGN: Record<AlignType, (p: Pt, q: Pt, tol: number) => boolean> = {
  vertical: (p, q, tol) => q.page === p.page && q.line !== p.line && Math.abs(q.x - p.x) < tol,
  facing: (p, q, tol) =>
    q.page !== p.page && Math.ceil(q.page / 2) === Math.ceil(p.page / 2) && q.line === p.line && Math.abs(projected(p, q) - p.x) < tol,
  backToBack: (p, q, tol) =>
    q.page !== p.page && Math.floor(q.page / 2) === Math.floor(p.page / 2) && q.line === p.line && Math.abs(projected(p, q) - p.x) < tol,
  needle: (p, q, tol) =>
    q.page !== p.page && Math.abs(q.page - p.page) <= NEEDLE_DEPTH && q.line === p.line && Math.abs(projected(p, q) - p.x) < tol,
}

/** The facing page of an open spread (1|2, 3|4, …) and the other side of the same leaf (2|3, 4|5, …). */
export const facingPage = (page: number) => (page % 2 ? page + 1 : page - 1)
export const leafPage = (page: number) => (page % 2 ? page - 1 : page + 1)

/** First page of the spread that contains `page`. */
export const spreadStart = (page: number) => (page % 2 ? page : page - 1)

/** Pairs of points that align under the chosen rules (each pair once). */
export function alignedPairs<T extends Pt>(points: T[], tol: number, types: AlignType[]): { a: T; b: T; type: AlignType }[] {
  const out: { a: T; b: T; type: AlignType }[] = []
  points.forEach((a, i) =>
    points.slice(i + 1).forEach((b) => {
      const type = types.find((t) => ALIGN[t](a, b, tol))
      if (type) out.push({ a, b, type })
    }),
  )
  return out
}
