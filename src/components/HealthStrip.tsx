import { useState, type CSSProperties } from 'react'
import { Thermometer } from 'lucide-react'

export type HealthLevel = 'Healthy' | 'Warning' | 'Critical'
/** A stretch of the time range, `from` and `to` as 0–1 positions. */
export type HealthSpan = { from: number; to: number; level: HealthLevel }
export const healthColor: Record<HealthLevel, string> = { Healthy: 'var(--status-ok)', Warning: 'var(--status-warning)', Critical: 'var(--status-critical)' }

/** Fills the gaps between the given stretches with Healthy ones, so every point of the range has a level. */
const complete = (spans: HealthSpan[]) => {
  const sorted = [...spans].sort((a, b) => a.from - b.from), out: HealthSpan[] = []
  let at = 0
  for (const s of sorted) { if (s.from > at) out.push({ from: at, to: s.from, level: 'Healthy' }); out.push(s); at = Math.max(at, s.to) }
  if (at < 1) out.push({ from: at, to: 1, level: 'Healthy' })
  return out
}

type Props = {
  spans: HealthSpan[]; label?: string; describe?: (s: HealthSpan) => string; className?: string; style?: CSSProperties
  /** Shows which stretch is under the pointer (Healthy, Warning or Critical and its times). Off where the parent shows its own tooltip. */
  tooltip?: boolean
  /** The thermometer to the left of the bar, as under every chart. Off in the Health timeline, whose row already has a label. */
  icon?: boolean
}
/** The health bar: an optional thermometer, then a grey track with the warning and critical stretches on it. Used under charts and as the Policy row of the Health timeline. */
export function HealthStrip({ spans, label = 'Health over time', describe, className, style, tooltip = true, icon = false }: Props) {
  const bad = spans.filter(s => s.level !== 'Healthy')
  const [hover, setHover] = useState<{ x: number; span: HealthSpan } | null>(null)
  const all = complete(spans.filter(s => s.level !== 'Healthy'))
  const move = (el: HTMLElement, clientX: number) => {
    const r = el.getBoundingClientRect(), f = Math.min(Math.max((clientX - r.left) / r.width, 0), 1)
    setHover({ x: clientX - r.left, span: all.find(s => f >= s.from && f < s.to) ?? all[all.length - 1] })
  }
  return (
    <div className={`health-strip${className ? ` ${className}` : ''}`} style={style} role="img" aria-label={describe && bad.length ? `${label}: ${bad.map(describe).join(', ')}` : label}
      onPointerMove={tooltip && describe ? e => move(e.currentTarget, e.clientX) : undefined} onPointerLeave={() => setHover(null)}>
      {icon && <Thermometer size={14} className="strip-icon" aria-hidden />}
      <div className="health-strip-track">
        {spans.map((s, i) => <i key={i} style={{ left: `${s.from * 100}%`, width: `${(s.to - s.from) * 100}%`, background: healthColor[s.level] }} title={tooltip ? undefined : describe?.(s)} />)}
      </div>
      {hover && describe && (
        <span className="health-tip" role="tooltip" style={{ left: hover.x }}>
          <i className="dot" style={{ background: healthColor[hover.span.level] }} />{describe(hover.span)}
        </span>
      )}
    </div>
  )
}
