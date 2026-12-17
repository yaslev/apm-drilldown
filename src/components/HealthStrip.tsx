import { useRef, useState, type CSSProperties } from 'react'
import { Thermometer } from 'lucide-react'
import { healthAt, type HealthMoment } from '../data/health'

export type HealthLevel = 'Healthy' | 'Warning' | 'Critical'
/** A stretch of the time range, `from` and `to` as 0–1 positions. */
export type HealthSpan = { from: number; to: number; level: HealthLevel }
export const healthColor: Record<HealthLevel, string> = { Healthy: 'var(--status-ok)', Warning: 'var(--status-warning)', Critical: 'var(--status-critical)' }

type Props = {
  spans: HealthSpan[]; label?: string; describe?: (s: HealthSpan) => string; className?: string; style?: CSSProperties
  /** What the hover says about a 0–1 position. Defaults to the service's health at that moment. */
  momentAt?: (at: number) => HealthMoment
  /** Tells the parent which warning or critical stretch is under the pointer (null when none), so a chart can shade it. */
  onSpan?: (span: HealthSpan | null) => void
}
/** The health strip, one component everywhere (under every chart and as the Policy row of the Health timeline):
    a thermometer, then a grey track with the warning and critical stretches. Hovering it, thermometer included,
    shows the health of the system at that moment: its level, the stretch it belongs to and every policy's value. */
export function HealthStrip({ spans, label = 'Health over time', describe, className, style, momentAt = healthAt, onSpan }: Props) {
  const bad = spans.filter(s => s.level !== 'Healthy')
  const track = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<{ x: number; moment: HealthMoment } | null>(null)
  const move = (clientX: number) => {
    const r = track.current!.getBoundingClientRect(), x = Math.min(Math.max(clientX - r.left, 0), r.width)
    const f = r.width ? x / r.width : 0
    setHover({ x, moment: momentAt(f) })
    onSpan?.(bad.find(s => f >= s.from && f < s.to) ?? null)
  }
  const m = hover?.moment
  return (
    <div className={`health-strip${className ? ` ${className}` : ''}`} style={style} role="img"
      aria-label={describe && bad.length ? `${label}: ${bad.map(describe).join(', ')}` : label}
      onPointerMove={e => move(e.clientX)} onPointerLeave={() => { setHover(null); onSpan?.(null) }}>
      <Thermometer size={14} className="strip-icon" aria-hidden />
      <div className="health-strip-track" ref={track}>
        {bad.map((s, i) => <i key={i} style={{ left: `${s.from * 100}%`, width: `${(s.to - s.from) * 100}%`, background: healthColor[s.level] }} />)}
      </div>
      {m && (
        <div className={`health-tip${hover.x > (track.current?.clientWidth ?? 0) / 2 ? ' is-left' : ''}`} role="tooltip" style={{ left: hover.x }}>
          <time>{m.time}</time>
          <span className="health-tip-head"><i className="dot" style={{ background: healthColor[m.level] }} /><strong>{m.level}</strong><span>{m.stretch}</span></span>
          {m.policies.map(p => (
            <span className="health-tip-row" key={p.name}><i className="dot" style={{ background: healthColor[p.level] }} /><span>{p.name}</span><b>{p.value}</b></span>
          ))}
        </div>
      )}
    </div>
  )
}
