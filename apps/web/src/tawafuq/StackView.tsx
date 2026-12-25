import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ALIGN, NEEDLE_DEPTH } from './align'
import { occurrences, type LayoutIndex, type PageWord } from './data'

const PAGE_W = 0.62
const LINES = 15
const GAP = 0.09

/** Distance from the spine (0..1): even pages keep x, odd pages mirror it (closed-book geometry). */
const fromSpine = (w: PageWord) => (w.page % 2 === 0 ? w.x : 1 - w.x)
const toScene = (w: PageWord) => ({ x: -PAGE_W / 2 + fromSpine(w) * PAGE_W, y: 0.5 - (w.line - 0.5) / LINES })

export function StackView({ index, lemma, page, tol }: { index: LayoutIndex; lemma: string; page: number; tol: number }) {
  const { t } = useTranslation()
  const pages = useMemo(() => {
    const out: number[] = []
    for (let p = Math.max(1, page - NEEDLE_DEPTH); p <= Math.min(index.pages, page + NEEDLE_DEPTH); p++) out.push(p)
    return out
  }, [index, page])
  const center = useMemo(() => occurrences(index, lemma, [page]), [index, lemma, page])
  const around = useMemo(() => occurrences(index, lemma, pages.filter((p) => p !== page)), [index, lemma, pages, page])
  const [selected, setSelected] = useState(0)
  const chosen: PageWord | null = center[Math.min(selected, center.length - 1)] ?? null
  const hits = useMemo(() => (chosen ? around.filter((q) => ALIGN.needle(chosen, q, tol)) : []), [around, chosen, tol])
  const host = useRef<HTMLDivElement>(null)
  const [webgl, setWebgl] = useState(true)

  useEffect(() => {
    const el = host.current
    if (!el) return
    let disposed = false
    let cleanup = () => {}
    void (async () => {
      const THREE = await import('three')
      const { OrbitControls } = await import('three/addons/controls/OrbitControls.js')
      if (disposed) return
      let renderer: InstanceType<typeof THREE.WebGLRenderer>
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      } catch {
        setWebgl(false)
        return
      }
      const width = el.clientWidth || 600
      const height = 380
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
      renderer.setSize(width, height)
      el.appendChild(renderer.domElement)
      renderer.domElement.setAttribute('aria-hidden', 'true')

      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(35, width / height, 0.01, 50)
      camera.position.set(1.5, 0.9, 2.1)
      const controls = new OrbitControls(camera, renderer.domElement)
      controls.enableDamping = true
      controls.target.set(0, 0, 0)

      const disposables: { dispose: () => void }[] = []
      const track = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x)
      const z0 = ((pages.length - 1) / 2) * GAP
      const zOf = (p: number) => pages.indexOf(p) * GAP - z0

      const planeGeo = track(new THREE.PlaneGeometry(PAGE_W, 1))
      const edgeGeo = track(new THREE.EdgesGeometry(planeGeo))
      for (const p of pages) {
        const current = p === page
        const plane = new THREE.Mesh(
          planeGeo,
          track(new THREE.MeshBasicMaterial({ color: 0xf6f1e7, transparent: true, opacity: current ? 0.12 : 0.05, side: THREE.DoubleSide, depthWrite: false })),
        )
        plane.position.z = zOf(p)
        scene.add(plane)
        const edges = new THREE.LineSegments(edgeGeo, track(new THREE.LineBasicMaterial({ color: current ? 0x2ec4b6 : 0xe8b04b, transparent: true, opacity: current ? 0.9 : 0.35 })))
        edges.position.z = zOf(p)
        scene.add(edges)
      }
      // Spine along the left edge.
      const spine = new THREE.Mesh(track(new THREE.BoxGeometry(0.006, 1, pages.length * GAP)), track(new THREE.MeshBasicMaterial({ color: 0xe8b04b, transparent: true, opacity: 0.4 })))
      spine.position.x = -PAGE_W / 2
      scene.add(spine)

      const dot = track(new THREE.SphereGeometry(0.012, 12, 12))
      const hitSet = new Set(hits)
      const matFor = (color: number, opacity: number) => track(new THREE.MeshBasicMaterial({ color, transparent: true, opacity }))
      const mChosen = matFor(0xff6b8b, 1)
      const mHit = matFor(0xe8b04b, 1)
      const mOther = matFor(0x2ec4b6, 0.55)
      for (const w of [...center, ...around]) {
        const s = toScene(w)
        const m = new THREE.Mesh(dot, w === chosen ? mChosen : hitSet.has(w) ? mHit : mOther)
        m.position.set(s.x, s.y, zOf(w.page))
        if (w === chosen || hitSet.has(w)) m.scale.setScalar(1.6)
        scene.add(m)
      }
      if (chosen) {
        const s = toScene(chosen)
        const len = pages.length * GAP + 0.3
        const needle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.0035, 0.0035, len, 8)), matFor(0xff6b8b, 0.9))
        needle.rotation.x = Math.PI / 2
        needle.position.set(s.x, s.y, 0)
        scene.add(needle)
      }

      let raf = 0
      const loop = () => {
        controls.update()
        renderer.render(scene, camera)
        raf = requestAnimationFrame(loop)
      }
      loop()
      const resize = new ResizeObserver(() => {
        const w = el.clientWidth || width
        renderer.setSize(w, height)
        camera.aspect = w / height
        camera.updateProjectionMatrix()
      })
      resize.observe(el)
      cleanup = () => {
        cancelAnimationFrame(raf)
        resize.disconnect()
        controls.dispose()
        disposables.forEach((d) => d.dispose())
        renderer.dispose()
        renderer.domElement.remove()
      }
    })()
    return () => {
      disposed = true
      cleanup()
    }
  }, [pages, page, center, around, chosen, hits])

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_18rem]">
      <div>
        <p className="mb-2 text-sm text-muted">
          {t('tawafuq.stackLead', { n: NEEDLE_DEPTH })} {webgl && t('tawafuq.stackDrag')}
        </p>
        {webgl ? (
          <div ref={host} className="h-[380px] w-full overflow-hidden rounded-xl border border-white/10 bg-navy-2/60" data-testid="stack-canvas" />
        ) : (
          <p className="rounded-xl border border-rose/40 bg-rose/10 p-3 text-sm">{t('tawafuq.webgl')}</p>
        )}
      </div>
      <div className="text-sm">
        <h3 className="mb-2 font-semibold">{t('tawafuq.stackPick', { p: page })}</h3>
        {center.length === 0 ? (
          <p className="text-muted">{t('tawafuq.stackNone')}</p>
        ) : (
          <ul className="mb-4 flex flex-wrap gap-1.5">
            {center.map((w, i) => (
              <li key={w.ref}>
                <button
                  type="button"
                  aria-pressed={w === chosen}
                  onClick={() => setSelected(i)}
                  className="rounded-full border border-white/15 px-2.5 py-1 text-xs aria-pressed:border-rose aria-pressed:bg-rose/20"
                >
                  <span lang="ar" className="font-arabic text-base">
                    {w.form}
                  </span>{' '}
                  · {t('tawafuq.line')} {w.line}
                </button>
              </li>
            ))}
          </ul>
        )}
        {chosen && (
          <p data-testid="stack-summary" className="rounded-xl bg-white/5 p-3">
            {hits.length
              ? t('tawafuq.stackHits', { pages: [...new Set(hits.map((h) => h.page))].join(', ') })
              : t('tawafuq.stackNoHits', { n: NEEDLE_DEPTH })}
          </p>
        )}
        <p className="mt-3 text-xs text-gold">{t('tawafuq.caption')}</p>
      </div>
    </div>
  )
}
