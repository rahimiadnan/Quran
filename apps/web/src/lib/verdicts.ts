import type { Verdict } from '../engine'

export const VERDICT_STYLE: Record<Verdict, { icon: string; cls: string }> = {
  reproduced: { icon: '✅', cls: 'border-teal/60 bg-teal/15 text-teal' },
  recipe_dependent: { icon: '⚙️', cls: 'border-gold/60 bg-gold/15 text-gold' },
  not_reproduced: { icon: '❌', cls: 'border-rose/60 bg-rose/15 text-rose' },
  source_conflict: { icon: '📄', cls: 'border-violet-300/60 bg-violet-300/15 text-violet-200' },
  needs_external_check: { icon: '🔍', cls: 'border-sky-300/60 bg-sky-300/15 text-sky-200' },
  pending: { icon: '⏳', cls: 'border-white/30 bg-white/10 text-parchment' },
}
