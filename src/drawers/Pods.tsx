import { useState } from 'react'
import { Activity, BarChart3, Boxes, CalendarClock, ChevronDown, ChevronRight, CodeXml, List, Logs, PanelsTopLeft, Plus, Split, Workflow } from 'lucide-react'
import { Legend, TimeChart, useLegend, type Series } from '../components/charts'
import { IconButton, SearchInput, Title } from '../components/controls'
import { DataTable, ProgressBar, type Column } from '../components/data'
import { DrawerHeader, useDrawer, type DrawerTab } from '../components/Drawer'
import { Card, Grid, Panel, SideNav, Toolbar } from '../components/layout'
import { Count, HealthTag, QueryChip, Tag, type Tone } from '../components/tags'
import { DEPLOY, HEALTH_STRIP, ROLLBACK, TIME, ticks } from '../data/shared'
import { PODS } from '../data/errors'

/** Opened from a CPU dot in the Health timeline. */
export const podsCpuTab = (): DrawerTab => ({ id: 'pods-cpu', title: '5 pods high CPU', body: <PodsCpu /> })
export const podTab = (pod: Pod): DrawerTab => ({ id: `pod-${pod.name}`, title: pod.name, body: <PodDetails pod={pod} /> })

export type Status = 'Failed' | 'Pending' | 'Running'
/** `peak`: the pod's highest CPU use in the critical window, as % of its 1,000 mCores limit. */
export type Pod = { name: string; status: Status; node: string; age: string; restarts: number; cpu: string; memReq: string; peak?: number }
const tone: Record<Status, Tone> = { Failed: 'red', Pending: 'orange', Running: 'green' }

/** The 6 orders-api pods of the incident (the same pods the errors and logs name). 5 of them pass the 90% CPU policy at 07:05–07:07. */
const PEAKS = [94, 93, 95, 91, 92, 84]
const NODES = ['ip-10-0-12-48', 'ip-10-0-14-73', 'ip-10-0-12-48', 'ip-10-0-16-21', 'ip-10-0-14-73', 'ip-10-0-16-21']
export const ORDERS_PODS: Pod[] = PODS.map((name, i) => ({ name, status: 'Running', node: `${NODES[i]}.us-east-2.compute.internal`, age: '11m', restarts: 0, cpu: `${PEAKS[i] * 10} mCores`, memReq: '512 MiB', peak: PEAKS[i] }))
const pods = ORDERS_PODS
const LIMIT = 90
/** Each container of a pod: the app takes nearly all of the CPU, the sidecar a little. */
const containersOf = (p: Pod) => [{ name: 'orders-api', cpu: (p.peak ?? 0) * 10 - 38, mem: 371 }, { name: 'istio-proxy', cpu: 38, mem: 41 }]

/** Per minute, 07:00–07:15: steady, climbing after the 07:04 deploy, flat at the peak while Redis refuses clients, back down after the 07:07 rollback. */
const shape = [0.43, 0.42, 0.44, 0.43, 0.72, 1, 1, 0.58, 0.44, 0.43, 0.42, 0.44, 0.43, 0.42, 0.43, 0.44]
const COLORS = ['green-500', 'cyan-500', 'blue-500', 'purple-600', 'magenta-500', 'yellow-500']
const cpu: Series[] = pods.map((p, i) => ({ name: p.name, label: `…${p.name.slice(-5)}  ${p.peak}%`, color: `var(--c-${COLORS[i]})`, values: shape.map((f, m) => +(f * p.peak! + ((m + i) % 3) - 1).toFixed(1)) }))
const threshold: Series = { name: 'Policy: CPU above 90%', color: 'var(--status-critical)', dashed: true, values: Array(16).fill(LIMIT) }

type Row = { pod: Pod; container?: { name: string; cpu: number; mem: number } }

function PodsCpu() {
  const { open } = useDrawer()
  const [q, setQ] = useState(''), [overview, setOverview] = useState(true), [grouped, setGrouped] = useState(true)
  const [expanded, setExpanded] = useState<string[]>([])
  const legend = useLegend(cpu)
  const match = q.trim().toLowerCase()
  const shown = pods.filter(p => !match || `${p.name} ${p.node}`.toLowerCase().includes(match))
  const rows: Row[] = grouped
    ? shown.flatMap(pod => [{ pod }, ...(expanded.includes(pod.name) ? containersOf(pod).map(container => ({ pod, container })) : [])])
    : shown.flatMap(pod => containersOf(pod).map(container => ({ pod, container })))
  const toggle = (name: string) => setExpanded(e => e.includes(name) ? e.filter(n => n !== name) : [...e, name])
  const high = (p: Pod) => (p.peak ?? 0) > LIMIT
  const columns: Column<Row>[] = [
    { key: 'name', header: grouped ? 'Pod' : 'Container', width: 290, render: ({ pod, container }) => container
      ? <span className={grouped ? 'pod-container' : undefined} title={`${pod.name}/${container.name}`}>{grouped ? container.name : `${pod.name}/${container.name}`}</span>
      : <span className="row pod-name">
          <IconButton icon={expanded.includes(pod.name) ? ChevronDown : ChevronRight} label={`${expanded.includes(pod.name) ? 'Hide' : 'Show'} containers of ${pod.name}`} size={14} onClick={e => { e.stopPropagation(); toggle(pod.name) }} />
          <span className="truncate" title={pod.name}>{pod.name}</span><Count>2</Count>
        </span> },
    { key: 'health', header: 'Health', width: 100, render: ({ pod, container }) => container ? null : <HealthTag value={high(pod) ? 'Critical' : 'Healthy'} /> },
    { key: 'status', header: 'Status', width: 90, render: ({ pod, container }) => container ? <Tag tone="green">Running</Tag> : <span className="row"><Tag tone={tone[pod.status]}>2</Tag></span> },
    { key: 'node', header: 'Node', width: 130, render: ({ pod }) => <Tag>{pod.node.split('.')[0]}</Tag> },
    { key: 'restarts', header: 'Restarts', align: 'right', width: 80, render: ({ pod }) => pod.restarts },
    { key: 'cpu', header: <Title info>CPU (peak)</Title>, align: 'right', width: 120, render: ({ pod, container }) => <code className={!container && high(pod) ? 'is-critical-text' : undefined}>{container ? container.cpu : pod.peak! * 10} mCores</code> },
    { key: 'limit', header: 'CPU limits', align: 'right', width: 110, render: ({ container }) => <code>{container ? (container.name === 'istio-proxy' ? 100 : 900) : 1000} mCores</code> },
    { key: 'mem', header: 'Memory', align: 'right', width: 100, render: ({ container }) => <code>{container ? container.mem : 412} MiB</code> },
  ]
  return (
    <>
      <DrawerHeader title="Pods CPU utilization" chips={<><span className="title is-regular">Health:</span><HealthTag value="Critical" /></>}>
        <div className="meta"><span>Cluster<b>prod-eu</b></span><span>Namespace<b>orders</b></span><span>Deployment<b>orders-api</b></span></div>
      </DrawerHeader>
      <div className="drawer-body">
        <Card flush>
          <Toolbar end={
            <div className="query-row">
              <Title icon={Split}>Grouped by</Title>
              {grouped ? <QueryChip parts={[{ text: 'Pod', kind: 'value' }]} onRemove={() => setGrouped(false)} /> : null}
              <IconButton icon={Plus} label="Group by pod" size={14} disabled={grouped} onClick={() => setGrouped(true)} />
            </div>}>
            <Title>{grouped ? 'Pods' : 'Containers'}</Title><Count>{grouped ? shown.length : shown.length * 2}</Count>
            <SearchInput value={q} onChange={setQ} placeholder="Search pods, nodes…" width={260} />
          </Toolbar>
          <div className="explorer-overview">
            <button type="button" aria-expanded={overview} onClick={() => setOverview(!overview)}>{overview ? <ChevronDown size={16} aria-hidden /> : <ChevronRight size={16} aria-hidden />}<Title>Overview</Title></button>
            {overview && (
              <Card header={<Title info>CPU utilization · % of limit</Title>}>
                <div className="chart-with-side is-narrow">
                  <TimeChart label="CPU utilization by pod" series={[...legend.visible, threshold]} xTicks={TIME} yTicks={ticks({ '0%': 0, '50%': 50, '100%': 100 })} yMax={105}
                    format={v => `${v.toFixed(0)}%`} deployAt={DEPLOY} rollbackAt={ROLLBACK} health={HEALTH_STRIP} sync="pods-cpu" />
                  <Legend vertical title="Pod · peak CPU" items={cpu} {...legend} />
                </div>
              </Card>
            )}
          </div>
          <DataTable label={grouped ? 'Pods' : 'Containers'} columns={columns} rows={rows} rowKey={r => `${r.pod.name}/${r.container?.name ?? ''}`} minWidth={1000}
            onRowClick={r => open(podTab(r.pod), { replace: true })} rowLabel={r => `Open pod ${r.pod.name}`} empty="No pods match your search" />
        </Card>
      </div>
    </>
  )
}

const NAV = ([['Overview', PanelsTopLeft], ['Details', List], ['Relationships', Boxes], ['Logs', Logs], ['Metrics', Activity], ['Traces', Workflow], ['Events', CalendarClock], ['Configuration', CodeXml]] as const).map(([title, icon]) => ({ id: title, title, icon }))
const t = TIME
const memory: Series[] = [
  { name: 'Memory usage', color: 'var(--series-3)', values: [100, 102, 99, 100, 101, 102, 100, 99, 100, 101, 100, 102] },
  { name: 'Memory limits', color: 'var(--c-green-500)', dashed: true, values: Array(12).fill(143) },
  { name: 'Memory requests', color: 'var(--c-cyan-400)', dashed: true, values: Array(12).fill(64) },
]
const cpuPod: Series[] = [
  { name: 'CPU usage', color: 'var(--series-3)', values: [150, 160, 145, 150, 155, 148, 152, 140, 155, 150, 158, 150] },
  { name: 'CPU requests', color: 'var(--c-green-500)', dashed: true, values: Array(12).fill(100) },
  { name: 'CPU limits', color: 'var(--c-cyan-700)', dashed: true, values: Array(12).fill(200) },
]
const containers: Series[] = [{ name: 'Containers', color: 'var(--series-3)', values: Array(12).fill(1) }]
const network: Series[] = [
  { name: 'Received', color: 'var(--series-3)', values: [40, 52, 48, 60, 55, 50, 58, 62, 54, 49, 57, 61] },
  { name: 'Sent', color: 'var(--c-purple-400)', values: [20, 26, 22, 30, 28, 25, 27, 31, 26, 24, 29, 30] },
]

/** Opened from a pod row. Copies the live Coralogix resource drawer: side nav on the left, live status and key metrics. */
function PodDetails({ pod }: { pod: Pod }) {
  const [section, setSection] = useState('Overview')
  const m = useLegend(memory), c = useLegend(cpuPod)
  return (
    <>
      <DrawerHeader icon={<Boxes size={16} aria-hidden />} title={<><span className="is-regular">Pods /</span> {pod.name}</>} chips={<Tag tone={tone[pod.status]}>{pod.status.toUpperCase()}</Tag>}>
        <div className="meta"><span>UID<b>d4775b9a-b230-4f22-b5fe-7b9617cf788</b></span><span>Cluster<b>prod-eu</b></span><span>Namespace<b>orders</b></span><span>Node<b>{pod.node}</b></span></div>
      </DrawerHeader>
      <div className="drawer-split">
        <SideNav items={NAV} active={section} onSelect={setSection} />
        <div className="drawer-body">
          {section !== 'Overview' ? <p className="empty">{section} is not designed in the Figma Make file.</p> : <>
            <Panel>
              <Title info>Live status</Title>
              <Grid min={180}>
                <div className="live-tile"><span>Restarts</span><strong>{pod.restarts}</strong></div>
                <div className="live-tile"><span>CPU</span><strong>152.3 mCores</strong><ProgressBar value={76} color="var(--status-severe)" label="CPU" /></div>
                <div className="live-tile"><span>CPU requests</span><strong>100 mCores</strong></div>
                <div className="live-tile"><span>Memory</span><strong>79.86 MiB</strong><ProgressBar value={62} color="var(--series-3)" label="Memory" /></div>
                <div className="live-tile"><span>Memory requests</span><strong>64 MiB</strong></div>
                <div className="live-tile"><span>Containers</span><strong>1</strong></div>
              </Grid>
            </Panel>
            <Panel>
              <Title icon={BarChart3} info>Key metrics</Title>
              <Grid min={300} pairs>
                <Card header={<Title info>Memory</Title>}><TimeChart label="Pod memory" series={m.visible} xTicks={t} yTicks={ticks({ '64 MiB': 64, '143.05 MiB': 143 })} yMin={40} yMax={150} format={v => `${v} MiB`} sync="pod" /><Legend items={memory} {...m} /></Card>
                <Card header={<Title info>CPU</Title>}><TimeChart label="Pod CPU" series={c.visible} xTicks={t} yTicks={ticks({ '100 mCores': 100, '200 mCores': 200 })} yMin={80} yMax={210} format={v => `${v} mCores`} sync="pod" /><Legend items={cpuPod} {...c} /></Card>
                <Card header={<Title>Containers</Title>}><TimeChart label="Pod containers" series={containers} xTicks={t} yTicks={ticks({ '0': 0, '1': 1 })} yMax={1.2} sync="pod" /></Card>
                <Card header={<Title>Network</Title>}><TimeChart label="Pod network" series={network} xTicks={t} yTicks={ticks({ '0': 0, '73.24 KiB': 73 })} yMax={80} format={v => `${v} KiB`} sync="pod" /><Legend items={network} /></Card>
              </Grid>
            </Panel>
          </>}
        </div>
      </div>
    </>
  )
}
