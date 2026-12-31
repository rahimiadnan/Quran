import { useTranslation } from 'react-i18next'

export interface ArcNode {
  label: string
  value: number
  color: string
  title: string
}

export interface ArcLink {
  a: number
  b: number
  weight: number
  strong: boolean
  title: string
}

/**
 * Nodes along a line with bars below (height ∝ √value) and arcs above (one per link).
 * Wide maps scroll inside their own box, never the page.
 */
export function ArcMap({
  nodes,
  links,
  selected,
  onSelect,
  label,
  spacing = 24,
  testid,
}: {
  nodes: ArcNode[]
  links: ArcLink[]
  selected: number | null
  onSelect: (i: number) => void
  label: string
  spacing?: number
  testid?: string
}) {
  const { t } = useTranslation()
  const pad = 44
  const width = pad * 2 + spacing * Math.max(1, nodes.length - 1)
  const x = (i: number) => pad + i * spacing
  const span = Math.max(spacing, ...links.map((l) => Math.abs(x(l.b) - x(l.a))))
  const arcTop = Math.min(span / 2, 260)
  const base = arcTop + 16
  const barMax = 120
  const labelH = 70
  const height = base + barMax + labelH
  const maxValue = Math.max(1, ...nodes.map((n) => n.value))
  const maxWeight = Math.max(1, ...links.map((l) => l.weight))
  const touches = (l: ArcLink) => selected === null || l.a === selected || l.b === selected
  // Draw faded arcs first so highlighted ones sit on top.
  const ordered = [...links].sort((p, q) => Number(touches(p)) - Number(touches(q)) || Number(p.strong) - Number(q.strong))
  return (
    <div className="overflow-x-auto rounded-xl bg-navy-2/60" data-testid={testid}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="group" aria-label={label} className="block">
        {ordered.map((l) => {
          const x1 = Math.min(x(l.a), x(l.b))
          const x2 = Math.max(x(l.a), x(l.b))
          const r = (x2 - x1) / 2
          const ry = Math.min(r, arcTop)
          const on = touches(l)
          return (
            <path
              key={`${l.a}-${l.b}`}
              d={`M ${x1} ${base} A ${r} ${ry} 0 0 1 ${x2} ${base}`}
              fill="none"
              stroke={l.strong ? 'var(--color-gold)' : 'var(--color-teal)'}
              strokeOpacity={on ? (l.strong ? 0.9 : 0.55) : 0.08}
              strokeWidth={1 + (3 * l.weight) / maxWeight}
            >
              <title>{l.title}</title>
            </path>
          )
        })}
        {nodes.map((n, i) => {
          const h = Math.max(2, Math.sqrt(n.value / maxValue) * barMax)
          const on = selected === i
          return (
            <g
              key={i}
              role="button"
              tabIndex={0}
              aria-pressed={on}
              aria-label={n.title}
              onClick={() => onSelect(i)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelect(i)
                }
              }}
              className="cursor-pointer focus:outline-none [&:focus-visible>circle]:stroke-gold"
            >
              <title>{n.title}</title>
              <rect x={x(i) - spacing / 2} y={0} width={spacing} height={height} fill="transparent" />
              <rect x={x(i) - Math.min(6, spacing / 3)} y={base + 6} width={Math.min(12, (spacing * 2) / 3)} height={h} rx={2} fill={n.color} opacity={selected === null || on ? 0.85 : 0.35} />
              <circle cx={x(i)} cy={base} r={on ? 6 : 4} fill={on ? 'var(--color-gold)' : n.color} stroke="transparent" strokeWidth={3} />
              <text
                x={x(i)}
                y={base + barMax + 16}
                transform={`rotate(-55 ${x(i)} ${base + barMax + 16})`}
                textAnchor="end"
                fontSize={10}
                fill={on ? 'var(--color-gold)' : 'var(--color-muted)'}
              >
                {n.label}
              </text>
            </g>
          )
        })}
      </svg>
      <p className="px-3 pb-2 text-xs text-muted">{t('cerap.arcLegend')}</p>
    </div>
  )
}
