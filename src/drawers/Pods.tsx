import { useState } from 'react'
import { Activity, BarChart3, Boxes, CalendarClock, CodeXml, ExternalLink, List, Logs, PanelsTopLeft, Plus, Search, Split, Workflow } from 'lucide-react'
import { Legend, TimeChart, useLegend, type Series } from '../components/charts'
import { Button, IconButton, SearchInput, Title } from '../components/controls'
import { DataTable, ProgressBar, type Column } from '../components/data'
import { DrawerHeader, useDrawer, type DrawerTab } from '../components/Drawer'
import { Card, Grid, Panel, SideNav, Toolbar } from '../components/layout'
import { Count, HealthTag, Tag, type Tone } from '../components/tags'
import { shift, ticks } from '../data/shared'

/** Opened from a CPU dot in the Health timeline. */
export const podsCpuTab = (): DrawerTab => ({ id: 'pods-cpu', title: '5 pods high CPU', body: <PodsCpu /> })
export const podTab = (pod: Pod): DrawerTab => ({ id: `pod-${pod.name}`, title: pod.name, body: <PodDetails pod={pod} /> })

export type Status = 'Failed' | 'Pending' | 'Running'
export type Pod = { name: string; status: Status; node: string; age: string; restarts: number; cpu: string; memReq: string }
const tone: Record<Status, Tone> = { Failed: 'red', Pending: 'orange', Running: 'green' }
// The pods listed in the Make file's metrics drawer.
const pods: Pod[] = ([
  ['currencyservice-5fcccf7b7c-5ztfw', 'Failed', 'ip-172-31-26-227', '7d', 7, '20 mCore', '180 MiB'], ['executor-dat-8f9a2c1b4d-3xkz7', 'Pending', 'ip-172-31-26-227', '4d 4h', 1, '20 mCore', '180 MiB'],
  ['executor-dat-9c2b3e4f5g-6ym8n', 'Running', 'ip-173-31-26-227', '5w 2d', 1, '80 mCore', '180 MiB'], ['executor-dat-7d8e9f0g1h-2zp4m', 'Running', 'ip-172-31-26-227', '4d 4h', 1, '20 mCore', '100 mCore'],
  ['paymentservice-6a7b8c9d0e-1wq5l', 'Pending', 'ip-172-31-26-227', '4d 4h', 1, '20 mCore', '180 MiB'], ['productcatalog-3d4e5f6g7h-8xr9k', 'Failed', 'ip-172-31-26-227', '7d', 7, '20 mCore', '180 MiB'],
  ['recommendationservice-2c3d4e5f-6ys0j', 'Pending', 'ip-172-31-26-227', '4d 4h', 1, '20 mCore', '180 MiB'], ['shippingservice-1b2c3d4e5f-7zt1i', 'Running', 'ip-173-31-26-227', '5w 2d', 1, '80 mCore', '180 MiB'],
  ['checkoutservice-0a1b2c3d4e-5wu2h', 'Running', 'ip-172-31-26-227', '4d 4h', 1, '20 mCore', '100 mCore'], ['adservice-9z8y7x6w5v-4tv3g', 'Pending', 'ip-172-31-26-227', '4d 4h', 1, '20 mCore', '180 MiB'],
] as const).map(([name, status, node, age, restarts, cpu, memReq]): Pod => ({ name, status, node: `${node}.us-east-2.compute.internal`, age, restarts, cpu, memReq }))

const wave = [36, 37, 38, 39, 38, 36, 34, 35, 36, 37, 38, 39, 40, 40.5, 41]
const cpu: Series[] = ['green-500', 'cyan-500', 'blue-500', 'purple-600', 'magenta-500'].map((c, i) => ({ name: `executor-dat… ${i + 1}`, label: 'executor-dat…  50 mcores', color: `var(--c-${c})`, values: shift(wave, i * 1.6 - (i ? 0 : 3)) }))
const days = ['06/16', '06/18', '06/21'].map((label, i) => ({ at: i / 2, label }))

function PodsCpu() {
  const { open } = useDrawer()
  const [draft, setDraft] = useState(''), [q, setQ] = useState('')
  const legend = useLegend(cpu)
  const columns: Column<Pod>[] = [
    { key: 'name', header: 'Name', width: 250, render: r => <span className="truncate" title={r.name}>{r.name}</span> },
    { key: 'status', header: 'Status', width: 90, render: r => <Tag tone={tone[r.status]}>{r.status}</Tag> },
    { key: 'node', header: 'Node', width: 140, render: r => <span className="truncate method-path" title={r.node}>{r.node}</span> },
    { key: 'age', header: 'Age', width: 70, render: r => r.age },
    { key: 'restarts', header: 'Restarts', align: 'right', width: 80, render: r => r.restarts },
    { key: 'cpu', header: <Title info>CPU</Title>, align: 'right', width: 90, render: r => r.cpu },
    { key: 'cpuReq', header: <Title info>CPU requests</Title>, align: 'right', width: 110, render: () => '400 mCore' },
    { key: 'memReq', header: 'Memory requests', align: 'right', width: 120, render: r => r.memReq },
    { key: 'mem', header: <Title info>Memory usage</Title>, align: 'right', width: 120, render: () => '256 MiB' },
    { key: 'containers', header: 'Containers', align: 'right', width: 90, render: () => 3 },
  ]
  const match = q.trim().toLowerCase()
  return (
    <>
      <DrawerHeader title="Pods CPU utilization" chips={<><span className="title is-regular">Health:</span><HealthTag value="Critical" /></>}>
        <div className="meta"><span>Environments<b>Production, staging</b></span></div>
      </DrawerHeader>
      <div className="drawer-body">
        <Panel>
          <div className="row is-between"><Title>Infrastructure monitoring</Title><Button variant="link" icon={ExternalLink}>View on the pods page</Button></div>
          <form className="row" onSubmit={e => { e.preventDefault(); setQ(draft) }}>
            <SearchInput value={draft} onChange={v => { setDraft(v); if (!v) setQ('') }} placeholder="Search pods, nodes, workloads…" width="100%" />
            <Button type="submit" variant="primary" icon={Search}>Search</Button>
          </form>
          <Card header={<Title info>CPU utilization</Title>}>
            <div className="chart-with-side is-narrow">
              <TimeChart label="CPU utilization by pod" series={legend.visible} xTicks={days} yTicks={ticks({ '25 mcores': 25, '50 mcores': 50 })} yMin={20} yMax={50} format={v => `${v.toFixed(1)} mcores`} height={220} sync="pods-cpu" />
              <Legend vertical title="Pod name · CPU" items={cpu} {...legend} />
            </div>
          </Card>
        </Panel>
        <Card flush>
          <Toolbar end={<div className="query-row"><Title icon={Split}>Grouped by</Title><IconButton icon={Plus} label="Add grouping" size={14} /></div>}><Title>Pods</Title><Count>21</Count></Toolbar>
          <DataTable label="Pods" columns={columns} rows={pods.filter(p => !match || `${p.name} ${p.node} ${p.status}`.toLowerCase().includes(match))} rowKey={r => r.name} minWidth={1100}
            onRowClick={p => open(podTab(p), { replace: true })} rowLabel={p => `Open pod ${p.name}`} empty="No pods match your search" />
        </Card>
      </div>
    </>
  )
}

const NAV = ([['Overview', PanelsTopLeft], ['Details', List], ['Relationships', Boxes], ['Logs', Logs], ['Metrics', Activity], ['Traces', Workflow], ['Events', CalendarClock], ['Configuration', CodeXml]] as const).map(([title, icon]) => ({ id: title, title, icon }))
const t = [{ at: 0, label: '11:35:00' }, { at: .5, label: '11:40:00' }, { at: 1, label: '11:45:00' }]
const memory: Series[] = [
  { name: 'Memory usage', color: 'var(--c-blue-500)', values: [100, 102, 99, 100, 101, 102, 100, 99, 100, 101, 100, 102] },
  { name: 'Memory limits', color: 'var(--c-green-500)', dashed: true, values: Array(12).fill(143) },
  { name: 'Memory requests', color: 'var(--c-cyan-400)', dashed: true, values: Array(12).fill(64) },
]
const cpuPod: Series[] = [
  { name: 'CPU usage', color: 'var(--c-blue-500)', values: [150, 160, 145, 150, 155, 148, 152, 140, 155, 150, 158, 150] },
  { name: 'CPU requests', color: 'var(--c-green-500)', dashed: true, values: Array(12).fill(100) },
  { name: 'CPU limits', color: 'var(--c-cyan-700)', dashed: true, values: Array(12).fill(200) },
]
const containers: Series[] = [{ name: 'Containers', color: 'var(--c-blue-500)', values: Array(12).fill(1) }]
const network: Series[] = [
  { name: 'Received', color: 'var(--c-blue-500)', values: [40, 52, 48, 60, 55, 50, 58, 62, 54, 49, 57, 61] },
  { name: 'Sent', color: 'var(--c-purple-400)', values: [20, 26, 22, 30, 28, 25, 27, 31, 26, 24, 29, 30] },
]

/** Opened from a pod row. Copies the live Coralogix resource drawer: side nav on the left, live status and key metrics. */
function PodDetails({ pod }: { pod: Pod }) {
  const [section, setSection] = useState('Overview')
  const m = useLegend(memory), c = useLegend(cpuPod)
  return (
    <>
      <DrawerHeader icon={<Boxes size={16} aria-hidden />} title={<><span className="is-regular">Pods /</span> {pod.name}</>} chips={<Tag tone={tone[pod.status]}>{pod.status.toUpperCase()}</Tag>}>
        <div className="meta"><span>UID<b>d4775b9a-b230-4f22-b5fe-7b9617cf788</b></span><span>Cluster<b>onlineboutique</b></span><span>Namespace<b>default</b></span><span>Node<b>{pod.node}</b></span></div>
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
                <div className="live-tile"><span>Memory</span><strong>79.86 MiB</strong><ProgressBar value={62} color="var(--c-blue-500)" label="Memory" /></div>
                <div className="live-tile"><span>Memory requests</span><strong>64 MiB</strong></div>
                <div className="live-tile"><span>Containers</span><strong>1</strong></div>
              </Grid>
            </Panel>
            <Panel>
              <Title icon={BarChart3} info>Key metrics</Title>
              <Grid min={300} pairs>
                <Card header={<Title info>Memory</Title>}><TimeChart label="Pod memory" series={m.visible} xTicks={t} yTicks={ticks({ '64 MiB': 64, '143.05 MiB': 143 })} yMin={40} yMax={150} format={v => `${v} MiB`} height={170} sync="pod" /><Legend items={memory} {...m} /></Card>
                <Card header={<Title info>CPU</Title>}><TimeChart label="Pod CPU" series={c.visible} xTicks={t} yTicks={ticks({ '100 mCores': 100, '200 mCores': 200 })} yMin={80} yMax={210} format={v => `${v} mCores`} height={170} sync="pod" /><Legend items={cpuPod} {...c} /></Card>
                <Card header={<Title>Containers</Title>}><TimeChart label="Pod containers" series={containers} xTicks={t} yTicks={ticks({ '0': 0, '1': 1 })} yMax={1.2} height={150} sync="pod" /></Card>
                <Card header={<Title>Network</Title>}><TimeChart label="Pod network" series={network} xTicks={t} yTicks={ticks({ '0': 0, '73.24 KiB': 73 })} yMax={80} format={v => `${v} KiB`} height={150} sync="pod" /><Legend items={network} /></Card>
              </Grid>
            </Panel>
          </>}
        </div>
      </div>
    </>
  )
}
