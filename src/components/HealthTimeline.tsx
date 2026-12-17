import { useRef, useState, type ReactNode } from 'react'
import { CircleAlert, MoreHorizontal } from 'lucide-react'
import { useWidth } from './charts'
import { HealthStrip, type HealthSpan } from './HealthStrip'
import { useSyncedHover } from './chartSync'
import { IconButton } from './controls'

export type TimelineEvent = { at: number; level: 'Critical' | 'Warning'; /** The metric's value at this point; the row's value otherwise. */ value?: string }
export type TimelineRow = { name: string; threshold: string; events: TimelineEvent[]; value?: string; chips?: string[]; rule?: string; onPick?: (e: TimelineEvent) => void }
export type PolicyCheck = { name: string; value: string; color: string }
type Props = { times: string[]; policy: HealthSpan[]; checks: PolicyCheck[]; rows: TimelineRow[]; deployAt: number; date: string; timeAt: (at: number) => string }

const color = { Critical: 'var(--status-critical)', Warning: 'var(--status-warning)' }
type Tip = { x: number; y: number; body: ReactNode }

/** One row per health check, with an event dot at the minute it broke. `at` is a 0–1 position in the time range. */
export function HealthTimeline({ times, policy, checks, rows, deployAt, date, timeAt }: Props) {
  const [ref, width] = useWidth()
  const root = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useSyncedHover('page')
  const [tip, setTip] = useState<Tip | null>(null)
  const [deployHover, setDeployHover] = useState(false)

  const place = (x: number, y: number, body: ReactNode) => {
    const r = root.current!.getBoundingClientRect()
    setTip({ x: x - r.left, y: y - r.top, body })
  }
  const track = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect(), f = (clientX - r.left) / r.width
    setPosition(f < 0 || f > 1 ? null : f)
    return Math.min(Math.max(f, 0), 1)
  }
  const policyTip = (at: number) => (
    <><time>{date} {timeAt(at)}</time>{checks.map(c => <span className="timeline-tip-row" key={c.name}><i className="dot" style={{ background: c.color }} /><strong>{c.name}</strong><span>{c.value}</span></span>)}</>
  )
  const eventTip = (r: TimelineRow, e: TimelineEvent) => (
    <>
      <time>{date} {timeAt(e.at)}</time>
      <span className="timeline-tip-row"><i className="dot" style={{ background: color[e.level] }} /><strong>{r.name}</strong>{r.chips ? r.chips.map(c => <b key={c}>{c}</b>) : <span>{e.value ?? r.value}</span>}</span>
      <span className={`timeline-tip-rule is-${e.level.toLowerCase()}`}><CircleAlert size={14} aria-hidden />{e.level}: <em>Threshold{r.rule ? `: ${r.rule}` : ` ${r.threshold}`}</em></span>
    </>
  )
  const flip = tip && root.current ? tip.x > root.current.clientWidth / 2 : false
  return (
    <div className="timeline-wrap" ref={root} onPointerMove={e => track(e.clientX)} onPointerLeave={() => { setPosition(null); setTip(null) }}>
      <div className="timeline" role="table" aria-label="Health checks over time">
        <div className="timeline-row is-head" role="row">
          <span role="columnheader" aria-label="Check" />
          <div className="timeline-track" role="columnheader" aria-label="Time" ref={ref}>{times.map(t => <span key={t}>{t}</span>)}</div>
        </div>
        {/* Deploys get their own row; the guide line through the checks shows only while the marker is hovered or focused. */}
        <div className="timeline-row is-deploys" role="row">
          <strong role="cell">Deploys</strong>
          <div className="timeline-track" role="cell">
            <span className="timeline-deploy-mark" role="img" tabIndex={0} aria-label={`Deploy, ${timeAt(deployAt)}`} style={{ left: `${deployAt * 100}%` }}
              onPointerEnter={ev => { const b = ev.currentTarget.getBoundingClientRect(); setDeployHover(true); place(b.left + b.width / 2, b.top + b.height / 2, <><time>{date} {timeAt(deployAt)}</time><span className="timeline-tip-row"><i className="dot is-deploy" /><strong>Deploy</strong></span></>) }}
              onPointerLeave={() => { setDeployHover(false); setTip(null) }}
              onFocus={ev => { const b = ev.currentTarget.getBoundingClientRect(); setDeployHover(true); place(b.left + b.width / 2, b.top + b.height / 2, <><time>{date} {timeAt(deployAt)}</time><span className="timeline-tip-row"><i className="dot is-deploy" /><strong>Deploy</strong></span></>) }}
              onBlur={() => { setDeployHover(false); setTip(null) }} />
          </div>
        </div>
        <div className="timeline-row" role="row">
          <strong role="cell">Policy</strong>
          <div className="timeline-track" role="cell" aria-label="Overall health over time" onPointerMove={e => place(e.clientX, e.clientY, policyTip(track(e.clientX)))} onPointerLeave={() => setTip(null)}>
            <HealthStrip spans={policy} tooltip={false} label="Overall health over time" describe={p => `${p.level} ${timeAt(p.from).slice(0, 5)}–${timeAt(p.to).slice(0, 5)}`} />
          </div>
        </div>
        {rows.map(r => (
          <div className="timeline-row" role="row" key={r.name}>
            <span role="cell" className="timeline-name"><strong className="truncate" title={r.name}>{r.name}</strong><IconButton icon={MoreHorizontal} label={`${r.name} actions`} size={14} /></span>
            <div className="timeline-track" role="cell">
              {r.events.map((e, i) => {
                const show = (el: HTMLElement) => { const b = el.getBoundingClientRect(); place(b.left + b.width / 2, b.top + b.height / 2, eventTip(r, e)) }
                return <button type="button" key={i} className="timeline-dot" aria-label={`${r.name}, ${e.level}, ${timeAt(e.at)}`} style={{ left: `${e.at * 100}%`, background: color[e.level], color: color[e.level] }}
                  onPointerEnter={ev => show(ev.currentTarget)} onPointerLeave={() => setTip(null)}
                  onClick={() => r.onPick?.(e)} onFocus={ev => { show(ev.currentTarget); setPosition(e.at) }} onBlur={() => { setTip(null); setPosition(null) }} />
              })}
            </div>
          </div>
        ))}
        {width > 0 && <svg className="timeline-deploy" width={width} height="100%">
          {deployHover && <line className="deploy-guide" x1={deployAt * width} x2={deployAt * width} y1={52} y2="100%" />}
          {position !== null && <line className="crosshair" x1={position * width} x2={position * width} y1={0} y2="100%" />}
        </svg>}
      </div>
      {tip && <div className="timeline-tip" role="tooltip" style={{ top: Math.max(tip.y - 24, 0), ...(flip ? { right: root.current!.clientWidth - tip.x + 16 } : { left: tip.x + 16 }) }}>{tip.body}</div>}
    </div>
  )
}
