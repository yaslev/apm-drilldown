import { useState } from 'react'
import { Crosshair, MoreVertical, ZoomIn, ZoomOut } from 'lucide-react'
import { useWidth } from '../components/charts'
import { IconButton, SearchInput, SegmentedControl, Select } from '../components/controls'
import { useDrawer } from '../components/Drawer'
import { Card } from '../components/layout'
import { dependencyTab } from '../drawers/Dependency'
import { HealthTag } from '../components/tags'
import { ServiceIcon, type Runtime } from '../components/ServiceIcon'
import type { Health } from '../data/types'

type Row = { name: string; runtime: Runtime; relation: 'Current' | 'Upstream' | 'Downstream'; health: Health; type: string; requests: string }
const C = 'Critical', W = 'Warning', H = 'Healthy', U = 'Unavailable', up = 'Upstream', down = 'Downstream'
const rows = ([
  ['Blueptints-sink', 'java', 'Current', C, 'Service', '3000.000.000'], ['powerSimulator', 'python', up, C, 'Non instrumented', '300.000.000'],
  ['postgres', 'postgres', up, C, 'Instrumented'], ['stressTester', 'python', up, C, 'Database'], ['loadBalancer', 'python', up, C, 'Service'], ['mysql', 'postgres', up, W, 'Messaging Bus'],
  ['performanceEvaluator', 'python', down, W, 'Instrumented'], ['capacityTester', 'python', down, U, 'Service'], ['responseTimeCh…', 'python', down, U, 'Messaging Bus'],
  ['trafficSimulator', 'python', down, H, 'Instrumented'], ['cassandra', 'postgres', down, H, 'Service'], ['bandwidthTester', 'python', down, H, 'Messaging Bus'],
  ['loadProfiler', 'python', down, H, 'Non instrumented'], ['postgres', 'postgres', down, H, 'Service'],
] as const).map(([name, runtime, relation, health, type, requests = '1.345.34354']): Row => ({ name, runtime, relation, health, type, requests }))

/* The map on the right follows the Coralogix "Analyze" dependency map, kept simple: the service in the middle,
   the first upstream services on the left and downstream ones on the right, curved lines with the latency,
   and cards with icon, name, health tag and request count. */
type Node = { name: string; runtime: Runtime; health: Health; type: string; requests: string; latency?: string }
// One request volume per row, used by both the list and the map, so the two always agree and no two services share a number.
const volumes = [569, 571, 31, 1, 412, 96, 233, 27, 12, 845, 120, 64, 8, 3]
const LATENCY: Record<string, string> = { powerSimulator: '3.23 s', postgres: '603 µs', stressTester: '6.5 ms', performanceEvaluator: '41 ms', capacityTester: '1.2 s', 'responseTimeCh…': '18 ms' }
const pick = (rel: 'Upstream' | 'Downstream') => rows.map((r, i) => ({ r, i })).filter(({ r }) => r.relation === rel)
const sideNodes = (rel: 'Upstream' | 'Downstream'): Node[] => pick(rel).slice(0, 3).map(({ r, i }) => ({ ...r, requests: `${volumes[i]} ${volumes[i] === 1 ? 'request' : 'requests'}`, latency: LATENCY[r.name] }))
const upstream = sideNodes('Upstream'), downstream = sideNodes('Downstream')
const current: Node = { name: 'Blueptints-sink', runtime: 'java', health: C, type: 'Service', requests: `${volumes[0]} requests` }

function MapCard({ node, current: isCurrent, style }: { node: Node; current?: boolean; style: React.CSSProperties }) {
  return (
    <div className={`dep-node${isCurrent ? ' is-current' : ''}`} style={style} title={`${node.name} · ${node.health}`}>
      <span className="dep-node-icon"><ServiceIcon runtime={node.runtime} size={18} /></span>
      {/* Name, health as the same status tag used everywhere else, then the request volume. */}
      <span className="dep-node-text"><strong className="truncate">{node.name}</strong><span><HealthTag value={node.health} /></span><span className="truncate">{node.requests}</span></span>
    </div>
  )
}

function DependencyMap() {
  const [ref, width] = useWidth()
  // Cards shrink with the pane so all three columns always fit, leaving room for the latency labels between them.
  const W = Math.min(170, Math.max(120, (width - 32 - 2 * 56) / 3)), H = 72, height = 488, gap = 16
  const colX = [16, width / 2 - W / 2, width - W - 16]
  const ys = (n: number) => Array.from({ length: n }, (_, i) => (height - (n * H + (n - 1) * gap)) / 2 + i * (H + gap))
  const cy = (height - H) / 2
  const curve = (x1: number, y1: number, x2: number, y2: number) => `M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`
  const up = ys(upstream.length), down = ys(downstream.length)
  const more = (rel: 'Upstream' | 'Downstream') => pick(rel).length - 3
  return (
    <div className="dep-map" ref={ref} style={{ height }}>
      {width > 0 && <>
        <svg className="dep-lines" width={width} height={height} aria-hidden>
          {upstream.map((n, i) => <g key={n.name + i}><path d={curve(colX[0] + W, up[i] + H / 2, colX[1], cy + H / 2)} /><text x={(colX[0] + W + colX[1]) / 2} y={(up[i] + cy) / 2 + H / 2 + 4} textAnchor="middle">{n.latency}</text></g>)}
          {downstream.map((n, i) => <g key={n.name + i}><path d={curve(colX[1] + W, cy + H / 2, colX[2], down[i] + H / 2)} /><text x={(colX[1] + W + colX[2]) / 2} y={(down[i] + cy) / 2 + H / 2 + 4} textAnchor="middle">{n.latency}</text></g>)}
        </svg>
        {upstream.map((n, i) => <MapCard key={n.name + i} node={n} style={{ left: colX[0], top: up[i], width: W, height: H }} />)}
        <MapCard node={current} current style={{ left: colX[1], top: cy, width: W, height: H }} />
        {downstream.map((n, i) => <MapCard key={n.name + i} node={n} style={{ left: colX[2], top: down[i], width: W, height: H }} />)}
        <span className="dep-more" style={{ left: colX[0], top: up[up.length - 1] + H + 8, width: W }}>+{more('Upstream')} more upstream</span>
        <span className="dep-more" style={{ left: colX[2], top: down[down.length - 1] + H + 8, width: W }}>+{more('Downstream')} more downstream</span>
      </>}
      <div className="dep-tools"><IconButton icon={ZoomIn} label="Zoom in" size={14} /><IconButton icon={ZoomOut} label="Zoom out" size={14} /><IconButton icon={Crosshair} label="Center the map" size={14} /></div>
    </div>
  )
}
const opens = new Set(['trafficSimulator', 'cassandra'])
// Request volume per row: the number, how many times the current service's volume it is, and a bar, as in the Coralogix Analyze list.
const BASE = 569, MAX = Math.max(...volumes)
type Scope = 'All' | 'Upstream' | 'Downstream'

/* Left column copies the Coralogix "Analyze" dependency list: title with All / Upstream / Downstream,
   a full-width search, then Name and Request Volume rows with a menu, a 36px icon tile and a volume bar.
   The current service's row is tinted. */
export function Dependencies() {
  const [q, setQ] = useState(''), [scope, setScope] = useState<Scope>('All'), [latency, setLatency] = useState<'avg' | 'p95' | 'p99'>('avg')
  const { open } = useDrawer()
  const all = rows.map((r, i) => ({ ...r, volume: volumes[i] ?? 1 }))
  const shown = all.filter(r => (scope === 'All' || r.relation === scope || r.relation === 'Current') && r.name.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <Card flush>
      <div className="split has-dep-map">
        <div className="dep-list">
          <div className="dep-list-head">
            <h3>Dependency Map</h3>
            <SegmentedControl label="Dependencies shown" value={scope} segments={[{ value: 'All' }, { value: 'Upstream' }, { value: 'Downstream' }]} onChange={setScope} />
          </div>
          <div className="dep-list-search"><SearchInput value={q} onChange={setQ} placeholder="Search" width="100%" /></div>
          <div className="dep-list-table" role="table" aria-label="Dependencies">
            <div className="dep-list-row is-header" role="row"><span role="columnheader">Name</span><span role="columnheader">Request Volume</span></div>
            <div className="dep-list-body">
              {shown.length === 0 && <p className="empty">No services match your search</p>}
              {shown.map((r, i) => {
                const ratio = r.volume / BASE
                const name = <><span className="dep-node-icon"><ServiceIcon runtime={r.runtime} size={18} /></span><span className="truncate">{r.name}</span></>
                return (
                  <div key={r.name + i} className={`dep-list-row${r.relation === 'Current' ? ' is-current' : ''}`} role="row">
                    <span role="cell" className="dep-list-name">
                      <IconButton icon={MoreVertical} label={`${r.name} actions`} size={14} />
                      {opens.has(r.name) ? <button type="button" className="dep-list-link" onClick={() => open(dependencyTab(r.name))}>{name}</button> : name}
                    </span>
                    <span role="cell" className="dep-list-volume">
                      <span>{r.volume} ({ratio < 0.1 ? '<0.1' : +ratio.toFixed(1)}X)</span>
                      <span className="volume-bar"><i style={{ width: `${Math.max(r.volume / MAX * 100, 2)}%` }} /></span>
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
        <div className="dep-map-pane">
          <div className="dep-map-bar"><span>Based on 1000 traces</span><span className="divider" /><Select label="Latency" value={latency} options={['avg', 'p95', 'p99']} onChange={setLatency} /></div>
          <DependencyMap />
        </div>
      </div>
    </Card>
  )
}
