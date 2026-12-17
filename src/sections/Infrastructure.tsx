import { useState } from 'react'
import { Activity, ChartPie, ChevronDown, ChevronRight, Columns3, ExternalLink, Hexagon, Maximize, Plus, ShipWheel, Split, XCircle } from 'lucide-react'
import { Legend, Sparkline, useLegend, type Series } from '../components/charts'
import { Button, IconButton, Select, Title } from '../components/controls'
import { DataTable, Pagination, type Column } from '../components/data'
import { useDrawer } from '../components/Drawer'
import { Card, Grid, Toolbar } from '../components/layout'
import { Count, QueryChip, Tag, type Tone } from '../components/tags'
import { DEPLOY, curve } from '../data/shared'
import { podTab, type Pod } from '../drawers/Pods'

/* Copies the live Coralogix service "Resources" tab: the Kubernetes resources behind the service, grouped by type,
   with the same three overview cards as the Infrastructure Explorer. The numbers follow this page's incident:
   21 pods, of which 13 run after the deploy (5 failed, 3 pending), as in the Running pods chart. */

type Health = 'Critical' | 'Healthy' | 'Unmonitored'
type Resource = { name: string; health: Health; status: string; age: string; pod?: Pod; trend?: boolean }
type Group = { type: string; resources: Resource[] }
const healthTone: Record<Health, Tone> = { Critical: 'red', Healthy: 'green', Unmonitored: 'grey' }
const statusTone = (s: string): Tone => s === 'Failed' ? 'red' : s === 'Pending' ? 'orange' : 'green'
const NODE = 'ip-172-31-26-227.us-east-2.compute.internal'

const hashes = ['5fcccf7b7c-5ztfw', '8f9a2c1b4d-3xkz7', '9c2b3e4f5g-6ym8n', '7d8e9f0g1h-2zp4m', '6a7b8c9d0e-1wq5l', '3d4e5f6g7h-8xr9k', '2c3d4e5f6g-6ys0j']
const pods: Pod[] = Array.from({ length: 21 }, (_, i) => {
  const status = i < 5 ? 'Failed' : i < 8 ? 'Pending' : 'Running'
  const role = i % 3 === 2 ? 'worker' : 'api'
  return { name: `blueptints-sink-${role}-${hashes[i % hashes.length].replace(/^./, String.fromCharCode(97 + i))}`, status, node: NODE, age: i < 8 ? '11m' : ['21h 27min', '2d 7h', '4d 4h', '5w 2d'][i % 4], restarts: i < 5 ? 7 : i < 8 ? 1 : 0, cpu: '20 mCore', memReq: '180 MiB' }
})
const podHealth = (p: Pod): Health => p.status === 'Running' ? 'Healthy' : 'Critical'
const groups: Group[] = [
  { type: 'Containers', resources: pods.map(p => ({ name: `${p.name}/sink`, health: podHealth(p), status: p.status, age: p.age, trend: true })) },
  { type: 'Deployments', resources: [{ name: 'blueptints-sink-api', health: 'Critical', status: 'Available', age: '5w 2d' }, { name: 'blueptints-sink-worker', health: 'Healthy', status: 'Available', age: '5w 2d' }] },
  { type: 'Horizontal Pod Autoscalers', resources: [{ name: 'blueptints-sink-api', health: 'Healthy', status: 'Active', age: '5w 2d' }, { name: 'blueptints-sink-worker', health: 'Healthy', status: 'Active', age: '5w 2d' }] },
  { type: 'Pods', resources: pods.map(p => ({ name: p.name, health: podHealth(p), status: p.status, age: p.age, pod: p, trend: true })) },
  { type: 'Replica Sets', resources: [{ name: 'blueptints-sink-api-6d4f9c7b8', health: 'Critical', status: 'Available', age: '11m' }, { name: 'blueptints-sink-api-5fcccf7b7c', health: 'Healthy', status: 'Available', age: '2d 7h' }, { name: 'blueptints-sink-worker-8f9a2c1b4d', health: 'Healthy', status: 'Available', age: '4d 4h' }, { name: 'blueptints-sink-worker-7d8e9f0g1h', health: 'Healthy', status: 'Available', age: '5w 2d' }] },
  { type: 'Services', resources: [{ name: 'blueptints-sink', health: 'Healthy', status: 'Active', age: '5w 2d' }, { name: 'blueptints-sink-headless', health: 'Healthy', status: 'Active', age: '5w 2d' }] },
]
const total = groups.reduce((n, g) => n + g.resources.length, 0)
const countBy = <K extends string>(rs: Resource[], key: (r: Resource) => K) => rs.reduce((m, r) => ({ ...m, [key(r)]: (m[key(r)] ?? 0) + 1 }), {} as Partial<Record<K, number>>)

// CPU and memory per resource: they climb after the deploy and drop for the pods that failed.
const cpuTrend = (i: number) => curve({ base: 0.35, peak: 0.85, n: 20, seed: i + 2, noise: 0.08 })
const memTrend = (i: number) => curve({ base: 0.55, peak: 0.75, n: 20, seed: i + 9, noise: 0.03 })

const palette = ['blue-500', 'cyan-500', 'purple-600', 'green-500', 'magenta-500', 'orange-400'].map(c => `var(--c-${c})`)
const breakdown: Series[] = groups.map((g, i) => ({ name: g.type, color: palette[i], values: [g.resources.length] }))

/** Health Distribution: one stacked bar per resource type (critical, healthy, unmonitored). */
function HealthDistribution() {
  const max = Math.max(...groups.map(g => g.resources.length))
  return (
    <div className="health-dist" role="list" aria-label="Health by resource type">
      {[...groups].sort((a, b) => b.resources.length - a.resources.length).map(g => {
        const c = countBy(g.resources, r => r.health)
        return (
          <div className="health-dist-row" role="listitem" key={g.type} title={`${g.type}: ${c.Critical ?? 0} critical, ${c.Healthy ?? 0} healthy`}>
            <span className="truncate">{g.type}</span>
            <div className="health-dist-bar" style={{ width: `${(g.resources.length / max) * 100}%` }}>
              {(['Critical', 'Healthy', 'Unmonitored'] as const).map(h => c[h] ? <i key={h} className={`is-${h.toLowerCase()}`} style={{ flex: c[h] }} /> : null)}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** Health Overview: one hexagon per resource, coloured by its health. */
function HealthOverview() {
  const all = groups.flatMap(g => g.resources.map(r => ({ ...r, type: g.type }))).sort((a, b) => (a.health === 'Critical' ? 0 : 1) - (b.health === 'Critical' ? 0 : 1))
  const r = 10, w = Math.sqrt(3) * r, cols = 13
  const hex = (cx: number, cy: number) => Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 180 * (60 * k - 30); return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}` }).join(' ')
  const rows = Math.ceil(all.length / cols)
  return (
    <svg className="hex-grid" viewBox={`0 0 ${cols * w + w / 2 + 2} ${rows * r * 1.5 + r / 2 + 2}`} role="img" aria-label={`${all.filter(x => x.health === 'Critical').length} of ${all.length} resources critical`}>
      {all.map((x, i) => {
        const row = Math.floor(i / cols), col = i % cols
        return <polygon key={i} className={`is-${x.health.toLowerCase()}`} points={hex(1 + w / 2 + col * w + (row % 2 ? w / 2 : 0), 1 + r + row * r * 1.5)}><title>{`${x.type} · ${x.name} · ${x.health}`}</title></polygon>
      })}
    </svg>
  )
}

/** Resource Breakdown: pie of resources per type, with a legend that hides types. */
function ResourceBreakdown() {
  const legend = useLegend(breakdown)
  const shown = legend.visible, sum = shown.reduce((n, s) => n + s.values[0], 0)
  let start = -Math.PI / 2
  return (
    <div className="pie-with-legend">
      <svg width={96} height={96} viewBox="-48 -48 96 96" role="img" aria-label="Resources per type">
        {shown.length === 1 ? <circle r={46} fill={shown[0].color} /> : shown.map(s => {
          const a = (s.values[0] / sum) * Math.PI * 2, end = start + a
          const d = `M0 0L${(46 * Math.cos(start)).toFixed(2)} ${(46 * Math.sin(start)).toFixed(2)}A46 46 0 ${a > Math.PI ? 1 : 0} 1 ${(46 * Math.cos(end)).toFixed(2)} ${(46 * Math.sin(end)).toFixed(2)}Z`
          start = end
          return <path key={s.name} d={d} fill={s.color} stroke="var(--surface-card)" strokeWidth={1}><title>{`${s.name}: ${s.values[0]}`}</title></path>
        })}
      </svg>
      <Legend vertical title="Name" items={breakdown} {...legend} />
    </div>
  )
}

type Row = { id: string; group?: Group; resource?: Resource; index: number }

export function Infrastructure() {
  const { open } = useDrawer()
  const [openGroups, setOpenGroups] = useState(new Set<string>())
  const [grouped, setGrouped] = useState(true)
  const [overview, setOverview] = useState(true)
  const toggle = (type: string) => setOpenGroups(s => { const n = new Set(s); if (!n.delete(type)) n.add(type); return n })
  const rows: Row[] = grouped
    ? groups.flatMap(g => [{ id: g.type, group: g, index: 0 }, ...(openGroups.has(g.type) ? g.resources.map((r, i) => ({ id: `${g.type}-${r.name}`, resource: r, index: i })) : [])])
    : groups.flatMap(g => g.resources.map((r, i) => ({ id: `${g.type}-${r.name}`, resource: r, index: i })))
  const columns: Column<Row>[] = [
    { key: 'name', header: 'Name', width: 260, render: r => r.group
      ? <button type="button" className="tree" aria-expanded={openGroups.has(r.group.type)} onClick={e => { e.stopPropagation(); toggle(r.group!.type) }}>
          {openGroups.has(r.group.type) ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}<strong className="truncate">{r.group.type}</strong><Count>{r.group.resources.length}</Count>
        </button>
      : <span className={`truncate${grouped ? ' tree-child' : ''}`} title={r.resource!.name}>{r.resource!.name}</span> },
    { key: 'category', header: 'Resource Category', width: 150, render: r => r.resource && <span className="chip-tag"><ShipWheel size={14} aria-hidden />Kubernetes</span> },
    { key: 'health', header: <Title info>Health</Title>, width: 140, render: r => {
      if (r.resource) return <Tag tone={healthTone[r.resource.health]}>{r.resource.health}</Tag>
      const c = countBy(r.group!.resources, x => x.health)
      return <div className="row is-tight"><Tag tone="red">{c.Critical ?? 0}</Tag><Tag tone="green">{c.Healthy ?? 0}</Tag><Tag tone="grey">{c.Unmonitored ?? 0}</Tag></div>
    } },
    { key: 'status', header: 'Status', width: 150, render: r => {
      if (r.resource) return <Tag tone={statusTone(r.resource.status)}>{r.resource.status}</Tag>
      const c = countBy(r.group!.resources, x => x.status)
      return <div className="row is-tight">{Object.entries(c).sort(([a], [b]) => ['Running', 'Available', 'Active', 'Pending', 'Failed'].indexOf(a) - ['Running', 'Available', 'Active', 'Pending', 'Failed'].indexOf(b)).map(([s, n]) => <Tag key={s} tone={statusTone(s)}>{n}</Tag>)}</div>
    } },
    { key: 'age', header: 'Age', width: 90, render: r => r.resource?.age },
    { key: 'cpu', header: 'CPU Trend', width: 120, render: r => r.resource?.trend && <Sparkline label={`${r.resource.name} CPU`} values={cpuTrend(r.index)} max={1} deployAt={DEPLOY} /> },
    { key: 'memory', header: 'Memory Trend', width: 120, render: r => r.resource?.trend && <Sparkline label={`${r.resource.name} memory`} values={memTrend(r.index)} max={1} deployAt={DEPLOY} /> },
    { key: 'cloud', header: 'Cloud', width: 70, render: () => <span className="cloud-aws" aria-label="AWS">aws</span> },
    { key: 'region', header: 'Region', width: 110, render: () => <Tag>us-east-2</Tag> },
  ]
  return (
    <>
      <div className="row is-between"><Button variant="ghost" icon={Plus}>Show Dimensions</Button><Button variant="link" icon={ExternalLink}>Go to Infrastructure Explorer</Button></div>
      {/* The overview sits above the table, in its own card that folds (Yasmin moved it out of the table card). */}
      <Card flush>
        <div className={`resources-overview${overview ? '' : ' is-folded'}`}>
            <button type="button" className="tree" aria-expanded={overview} onClick={() => setOverview(!overview)}>{overview ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}<span className="title is-large">Overview</span></button>
            {/* Folded, the header keeps the three chart names (as on live Coralogix); clicking one opens the Overview again. */}
            {!overview && <div className="overview-folded">
              {([[Activity, 'Health Distribution', true], [Hexagon, 'Health Overview', false], [ChartPie, 'Resource Breakdown', true]] as const).map(([Icon, name, by]) => (
                <span key={name} className="overview-chip">
                  <button type="button" className="overview-chip-name" onClick={() => setOverview(true)}><Icon size={14} aria-hidden />{name}</button>
                  {by && <Select label={`${name} by`} value="Type" options={['Type']} />}
                </span>
              ))}
            </div>}
            {overview && <Grid min={260}>
              <Card header={<Title icon={Activity} info>Health Distribution</Title>} actions={<><IconButton icon={Maximize} label="Expand Health Distribution" size={14} /><Select label="Health Distribution by" value="Type" options={['Type']} /></>}><HealthDistribution /></Card>
              <Card header={<Title icon={Hexagon} info>Health Overview</Title>} actions={<IconButton icon={Maximize} label="Expand Health Overview" size={14} />}><HealthOverview /></Card>
              <Card header={<Title icon={ChartPie} info>Resource Breakdown</Title>} actions={<><IconButton icon={Maximize} label="Expand Resource Breakdown" size={14} /><Select label="Resource Breakdown by" value="Type" options={['Type']} /></>}><ResourceBreakdown /></Card>
            </Grid>}
          </div>
      </Card>
      <Card flush>
        <Toolbar end={<Button variant="ghost" icon={Columns3}>Columns</Button>}>
          <Title>All</Title><Count>{total}</Count>
          <div className="query-row"><Title icon={Split}>Grouped by</Title>{grouped && <QueryChip parts={[{ text: 'Type', kind: 'label' }]} onRemove={() => setGrouped(false)} />}<IconButton icon={Plus} label="Add grouping" size={14} onClick={() => setGrouped(true)} /><IconButton icon={XCircle} label="Clear grouping" size={14} onClick={() => setGrouped(false)} /></div>
        </Toolbar>
        <DataTable label="Resources" columns={columns} rows={rows} rowKey={r => r.id} minWidth={1150} maxHeight={520}
          onRowClick={r => r.group ? toggle(r.group.type) : r.resource?.pod && open(podTab(r.resource.pod))} rowLabel={r => r.group ? `Show ${r.group.type}` : `Open ${r.resource!.name}`} />
        <Pagination text={grouped ? `1 – ${groups.length} of ${groups.length}` : `1 – ${total} of ${total}`} page={1} pages={1} onPage={() => {}} />
      </Card>
    </>
  )
}
