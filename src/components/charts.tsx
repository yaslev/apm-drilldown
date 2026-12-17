import { healthAt } from '../data/health'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useSyncedHover } from './chartSync'
import { HealthStrip, type HealthSpan } from './HealthStrip'
import { DEPLOY_VERSION, ROLLBACK_VERSION, clockAt, describeSpan } from '../data/shared'

export type Series = { name: string; color: string; values: number[]; faint?: boolean; dashed?: boolean; label?: string }
export type { HealthSpan } from './HealthStrip'
type Tick = { at: number; label: string }

/** Measures its own width so chart text never stretches. */
export function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current!
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

/** Clock time at a 0–1 position, read from the axis ticks (HH:MM:SS). */
const clock = (ticks: Tick[], at: number) => {
  const s = (t: Tick) => t.label.split(':').reduce((sum, v) => sum * 60 + +v, 0)
  if (ticks.length < 2 || !/^\d\d:\d\d:\d\d$/.test(ticks[0].label)) return null
  const [a, b] = ticks, v = Math.round(s(a) + ((at - a.at) / (b.at - a.at)) * (s(b) - s(a)))
  return [v / 3600, (v / 60) % 60, v % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':')
}

/** The "Deploy" line. `x` is in pixels. */
export const DeployMarker = ({ x, height }: { x: number; height: number }) => (
  // Same diamond as the Deploys row in the Health timeline, on top of the dashed line.
  <g className="deploy" transform={`translate(${Math.round(x)} 0)`} role="img" aria-label="Deploy">
    <title>Deploy</title>
    <line y1={10} y2={height} /><rect x={-4} y={2} width={8} height={8} rx={1} transform="rotate(45 0 6)" />
  </g>
)

type TimeChartProps = {
  /** For a chart zoomed to a window: turns a point on the chart (0–1) into a point on the page's 15 minutes, so the health strip's hover tells the right time. */
  toPage?: (p: number) => number

  label: string; type?: 'line' | 'bar' | 'area'; series: Series[]
  xTicks: Tick[]; yTicks: Tick[]; yMax: number; yMin?: number
  height?: number; deployAt?: number; /** The rollback that ended the incident, drawn like the deploy. */ rollbackAt?: number; health?: HealthSpan[]; format?: (v: number, index: number) => string
  /** Draws area series on top of each other. */
  stacked?: boolean
  /** Replaces the tooltip rows under the time. */
  tip?: (index: number) => ReactNode
  /** One label under each bar instead of time ticks. */
  categories?: string[]
  /** Charts in the same group share the crosshair. Every time chart is in the page group unless told otherwise. */
  sync?: string
  /** Makes each bar (or the time under the pointer) clickable. */
  onPick?: (index: number) => void
  /** Shades a stretch of the range (0–1), e.g. the minute a drawer was opened for. */
  highlight?: { from: number; to: number; label?: string }
  /** Only these bars can be clicked; the others are drawn as usual. */
  canPick?: (index: number) => boolean
}
/** One plot height for every time chart on every page, so cards side by side line up. */
export const CHART_HEIGHT = 190

export function TimeChart({ toPage = p => p, label, type = 'line', series, xTicks, yTicks, yMax, yMin = 0, height = CHART_HEIGHT, deployAt, rollbackAt, health, format = String, categories, stacked, tip, sync = 'page', onPick, highlight, canPick = () => true }: TimeChartProps) {
  const [ref, width] = useWidth()
  const [position, setPosition] = useSyncedHover(categories ? undefined : sync)
  const [hovered, setHovered] = useState(false)
  const [stripSpan, setStripSpan] = useState<HealthSpan | null>(null)
  const left = Math.max(...yTicks.map(t => t.label.length)) * 6.2 + 12
  const right = 10, top = 24, strip = health ? 26 : 0, bottom = 22 + strip
  const w = Math.max(width - left - right, 1), h = height - top - bottom
  const n = Math.max(...series.map(s => s.values.length), 1)
  const bar = type === 'bar'
  const hover = position === null ? null : Math.min(n - 1, Math.floor(bar ? position * n : position * (n - 1) + 0.5))
  const x = (i: number) => left + (bar ? ((i + 0.5) / n) * w : (n > 1 ? i / (n - 1) : 0) * w)
  const y = (v: number) => top + h - ((v - yMin) / (yMax - yMin)) * h
  const tops = series.map((s, k) => stacked ? s.values.map((v, i) => v + series.slice(0, k).reduce((sum, p) => sum + p.values[i], 0)) : s.values)
  const path = (values: number[]) => values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('')
  const at = (clientX: number) => {
    const f = (clientX - ref.current!.getBoundingClientRect().left - left) / w
    const inside = f >= 0 && f <= 1
    setHovered(inside)
    setPosition(inside ? f : null)
  }
  const barW = Math.min((w / n) * 0.76, 44)
  const tipLeft = left + (position ?? 0) * w
  // Drops time labels that would overlap on a narrow chart.
  const gap = xTicks.length > 1 ? (xTicks[1].at - xTicks[0].at) * w : w
  const tickStep = Math.max(1, Math.ceil(62 / gap))
  // The point (or bar) the deploy falls on: hovering it adds the deploy to the tooltip.
  const indexAt = (at?: number) => at === undefined ? null : bar ? Math.min(n - 1, Math.floor(at * n)) : Math.round(at * (n - 1))
  const releases = [
    { at: deployAt, index: indexAt(deployAt), name: `Deploy ${DEPLOY_VERSION}` },
    { at: rollbackAt, index: indexAt(rollbackAt), name: `Rollback ${ROLLBACK_VERSION}` },
  ].filter(r => r.at !== undefined) as { at: number; index: number; name: string }[]
  const heading = hover === null ? null : categories ? categories[hover] : clock(xTicks, position!)
  const named = series.filter(s => !s.faint && s.values[hover ?? 0] !== undefined)
  return (
    <div className={`chart${onPick && hover !== null && canPick(hover) ? ' is-pickable' : ''}`} ref={ref} style={{ height }} onClick={() => onPick && hover !== null && canPick(hover) && onPick(hover)} onPointerMove={e => at(e.clientX)} onPointerLeave={() => { setHovered(false); setPosition(null) }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={label}>
          {stripSpan && <rect className={`chart-health-band is-${stripSpan.level.toLowerCase()}`} x={left + stripSpan.from * w} y={top} width={(stripSpan.to - stripSpan.from) * w} height={h} />}
          {highlight && <g className="chart-highlight"><rect x={left + highlight.from * w} y={top} width={Math.max((highlight.to - highlight.from) * w, 2)} height={h} /><title>{highlight.label}</title></g>}
          {yTicks.map(t => <g key={t.label}><line className="gridline" x1={left} x2={left + w} y1={y(t.at)} y2={y(t.at)} /><text x={left - 8} y={y(t.at) + 4} textAnchor="end">{t.label}</text></g>)}
          {bar && Array.from({ length: n }, (_, i) => {
            let base = 0
            // As on live: the top of the whole stack has 2px rounded corners, the bottom and inner joins stay square.
            const topIndex = series.map(s => (s.values[i] ?? 0) > 0).lastIndexOf(true)
            return <g key={i} opacity={!hovered || hover === i ? 1 : 0.55}>{series.map((s, k) => {
              const v = s.values[i] ?? 0, y1 = y(base + v), bh = Math.max(y(base) - y1, 0); base += v
              const x0 = x(i) - barW / 2, r = Math.min(2, bh, barW / 2)
              if (k !== topIndex || r <= 0) return <rect key={s.name} x={x0} y={y1} width={barW} height={bh} fill={s.color} />
              return <path key={s.name} fill={s.color} d={`M${x0} ${y1 + bh}V${y1 + r}Q${x0} ${y1} ${x0 + r} ${y1}H${x0 + barW - r}Q${x0 + barW} ${y1} ${x0 + barW} ${y1 + r}V${y1 + bh}Z`} />
            })}</g>
          })}
          {type === 'area' && series.map((s, k) => {
            const floor = stacked && k ? tops[k - 1] : s.values.map(() => yMin)
            return <path key={s.name} d={`${path(tops[k])}${floor.map((v, i) => `L${x(i).toFixed(1)} ${y(v).toFixed(1)}`).reverse().join('')}Z`} fill={s.color} opacity={stacked ? 0.4 : 0.25} />
          })}
          {!bar && series.map((s, i) => <path key={s.name + i} d={path(tops[i])} fill="none" stroke={s.color} strokeWidth={s.faint ? 1.25 : 1.75} opacity={s.faint ? 0.4 : 1} strokeDasharray={s.dashed ? '4 4' : undefined} strokeLinejoin="round" />)}
          {categories
            ? categories.map((c, i) => i % Math.ceil(40 / (w / n)) === 0 && <text key={c} x={x(i)} y={height - 5} textAnchor="middle">{c}</text>)
            : xTicks.filter((_, i) => i % tickStep === 0).map(t => <text key={t.label} x={left + t.at * w} y={height - 5} textAnchor={t.at > 0.95 ? 'end' : t.at < 0.05 ? 'start' : 'middle'}>{t.label}</text>)}
          {hover !== null && !categories && <line className="crosshair" x1={left + position! * w} x2={left + position! * w} y1={top} y2={top + h} />}
          {releases.map(r => <DeployMarker key={r.name} x={left + r.at * w} height={top + h + strip} />)}
        </svg>
      )}
      {health && width > 0 && <HealthStrip spans={health} onSpan={setStripSpan} momentAt={p => healthAt(toPage(p))} describe={sp => describeSpan({ ...sp, from: toPage(sp.from), to: toPage(sp.to) })} style={{ position: 'absolute', left, width: w, top: top + h + 14 }} />}
      {hovered && hover !== null && named.length > 0 && (
        <div className="chart-tip" style={tipLeft > width / 2 ? { right: width - tipLeft + 10 } : { left: tipLeft + 10 }}>
          {heading && <strong>{heading}</strong>}
          {tip ? tip(hover) : named.map((s, i) => <span key={s.name + i}><i style={{ background: s.color }} />{s.name}<b>{format(s.values[hover], hover)}</b></span>)}
          {releases.filter(r => r.index === hover).map(r => <span key={r.name} className="chart-tip-deploy"><i className="is-deploy" />{r.name}<b>{clockAt(r.at)}</b></span>)}
        </div>
      )}
    </div>
  )
}

type LegendProps = { items: { name: string; color: string; label?: string }[]; hidden?: Set<string>; onToggle?: (name: string) => void; onAll?: () => void; vertical?: boolean; title?: string }
/** Legend. With `onToggle`, each item shows or hides its series. */
export function Legend({ items, hidden, onToggle, onAll, vertical, title }: LegendProps) {
  return (
    <div className={`legend${vertical ? ' is-vertical' : ''}`}>
      {title && <strong>{title}</strong>}
      {onAll && <label><input type="checkbox" checked={!hidden?.size} onChange={onAll} />Select all</label>}
      {items.map(i => {
        const body: ReactNode = <><i style={{ background: i.color }} />{i.label ?? i.name}</>
        return onToggle ? <button type="button" key={i.name} aria-pressed={!hidden?.has(i.name)} onClick={() => onToggle(i.name)}>{body}</button> : <span key={i.name}>{body}</span>
      })}
    </div>
  )
}

/** Show or hide series from a legend. */
export function useLegend(series: Series[]) {
  const [hidden, setHidden] = useState(new Set<string>())
  return {
    hidden,
    visible: series.filter(s => !hidden.has(s.name)),
    onToggle: (name: string) => setHidden(h => { const next = new Set(h); if (!next.delete(name)) next.add(name); return next }),
    onAll: () => setHidden(h => new Set(h.size ? [] : series.map(s => s.name))),
  }
}

export function HorizontalBars({ rows }: { rows: { name: string; value: number; color: string }[] }) {
  const max = Math.max(...rows.map(r => r.value))
  return (
    <div className="hbars">
      {rows.map((r, i) => <div key={i} title={`${r.name}: ${r.value}%`}><span>{r.value.toFixed(2)}%</span><span className="hbar-track"><i style={{ width: `${(r.value / max) * 100}%`, background: r.color }} /></span></div>)}
    </div>
  )
}

/** Small trend line for a table cell, as in the Coralogix resources table: a light area under a line, with the deploy marked. */
export function Sparkline({ values, max, color = 'var(--series-3)', deployAt, rollbackAt, label, width = 100, height = 22 }: { values: number[]; max: number; color?: string; deployAt?: number; rollbackAt?: number; label: string; width?: number; height?: number }) {
  const step = width / (values.length - 1), y = (v: number) => height - 1 - (v / max) * (height - 3)
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${(i * step).toFixed(1)} ${y(v).toFixed(1)}`).join('')
  return (
    <svg className="sparkline" width={width} height={height} role="img" aria-label={label}>
      <path d={`${line}L${width} ${height}L0 ${height}Z`} fill={color} fillOpacity={0.12} />
      <path d={line} fill="none" stroke={color} strokeWidth={1} />
      {[deployAt, rollbackAt].map((at, i) => at !== undefined && <line key={i} className="sparkline-deploy" x1={at * width} x2={at * width} y1={0} y2={height} />)}
    </svg>
  )
}
