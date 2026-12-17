import { useState } from 'react'
import { Crosshair, MoreVertical, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import { useWidth } from '../components/charts'
import { Button, IconButton, SearchInput, SegmentedControl, Switch, Title } from '../components/controls'
import { DataTable, Pagination, type Column } from '../components/data'
import { useDrawer } from '../components/Drawer'
import { Card, Toolbar } from '../components/layout'
import { dependencyTab } from '../drawers/Dependency'
import { ServiceIcon, type Runtime } from '../components/ServiceIcon'
import { Count } from '../components/tags'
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
const accent: Record<Health, string | undefined> = { Critical: 'var(--status-critical)', Warning: 'var(--status-warning)', Healthy: 'var(--status-ok)', Unavailable: undefined }

/* The map on the right follows the Coralogix "Analyze" dependency map, kept simple: the service in the middle,
   the first upstream services on the left and downstream ones on the right, curved lines with the latency,
   and cards with icon, name, type and request count. */
type Node = { name: string; runtime: Runtime; health: Health; type: string; requests: string; latency?: string }
const latencies = ['3.23 s', '603 µs', '6.5 ms', '41 ms', '1.2 s']
const pick = (rel: 'Upstream' | 'Downstream') => rows.filter(r => r.relation === rel)
const sideNodes = (rel: 'Upstream' | 'Downstream', offset: number): Node[] => pick(rel).slice(0, 3).map((r, i) => ({ ...r, requests: `${[571, 233, 31][i]} Requests`, latency: latencies[(i + offset) % latencies.length] }))
const upstream = sideNodes('Upstream', 0), downstream = sideNodes('Downstream', 2)
const current: Node = { name: 'Blueptints-sink', runtime: 'java', health: C, type: 'Service', requests: '569 Requests' }

function MapCard({ node, current: isCurrent, style }: { node: Node; current?: boolean; style: React.CSSProperties }) {
  return (
    <div className={`dep-node${isCurrent ? ' is-current' : ''}`} style={style} title={`${node.name} · ${node.health}`}>
      <span className="dep-node-icon"><ServiceIcon runtime={node.runtime} size={18} /></span>
      <span className="dep-node-text"><span className="dep-node-name">{node.health !== 'Healthy' && <i className="dot" style={{ background: accent[node.health] ?? 'var(--status-none)' }} aria-label={node.health} />}<strong className="truncate">{node.name}</strong></span><span className="truncate">{node.type}</span><span className="truncate">{node.requests}</span></span>
    </div>
  )
}

function DependencyMap() {
  const [ref, width] = useWidth()
  // Cards shrink with the pane so all three columns always fit, leaving room for the latency labels between them.
  const W = Math.min(170, Math.max(120, (width - 32 - 2 * 56) / 3)), H = 72, height = 400, gap = 16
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
const volumes = [569, 571, 31, 1, 412, 96, 233, 31, 12, 845, 120, 64, 8, 3]
const BASE = 569
type Scope = 'All' | 'Upstream' | 'Downstream'
const columns = (open: (name: string) => void): Column<Row & { volume: number }>[] => [
  { key: 'menu', header: <span className="sr-only">Actions</span>, width: 40, render: r => <IconButton icon={MoreVertical} label={`${r.name} actions`} size={14} /> },
  { key: 'name', header: 'Name', render: r => opens.has(r.name)
    ? <button type="button" className="title link-cell" onClick={() => open(r.name)}><ServiceIcon runtime={r.runtime} />{r.name}</button>
    : <span className="title"><ServiceIcon runtime={r.runtime} /><span className="truncate">{r.name}</span></span> },
  { key: 'volume', header: 'Request Volume', align: 'right', width: 150, render: r => (
    <span className="volume-cell"><span>{r.volume} ({(r.volume / BASE).toFixed(r.volume / BASE >= 1 ? 0 : 1)}X)</span><span className="volume-bar"><i style={{ width: `${Math.min(r.volume / Math.max(...volumes), 1) * 100}%` }} /></span></span>
  ) },
]
export function Dependencies() {
  const [q, setQ] = useState(''), [map, setMap] = useState(true), [scope, setScope] = useState<Scope>('All')
  const { open } = useDrawer()
  const all = rows.map((r, i) => ({ ...r, volume: volumes[i] ?? 1 }))
  const shown = all.filter(r => (scope === 'All' || r.relation === scope || r.relation === 'Current') && r.name.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <Card flush>
      <Toolbar end={<><Button variant="link" icon={RotateCcw} onClick={() => { setQ(''); setScope('All'); setMap(true) }}>Back to default</Button><Switch label="Context map" checked={map} onChange={setMap} /></>}>
        <Title>Services</Title><span className="row"><Count>{shown.length}</Count> / 25</span>
        <SegmentedControl label="Dependencies shown" value={scope} segments={[{ value: 'All' }, { value: 'Upstream' }, { value: 'Downstream' }]} onChange={setScope} />
        <SearchInput value={q} onChange={setQ} placeholder="Search" width={240} />
      </Toolbar>
      <div className={`split${map ? " has-dep-map" : " is-single"}`}>
        <div>
          {/* Kept simple like the Analyze list: name and request volume only; the left line still shows health. */}
          <DataTable label="Services" columns={columns(name => open(dependencyTab(name)))} rows={shown} rowKey={(r, i) => r.name + i} accent={r => accent[r.health]} maxHeight={400} empty="No services match your search" />
          <Pagination text={`1-${shown.length} of ${shown.length}`} page={1} pages={1} onPage={() => {}} />
        </div>
        {map && <DependencyMap />}
      </div>
    </Card>
  )
}
