import { useState } from 'react'
import { CircleAlert, Columns3, Maximize2, MoreVertical } from 'lucide-react'
import { Legend, TimeChart, useLegend, type Series } from '../components/charts'
import { Button, IconButton, SearchInput, Select, Title } from '../components/controls'
import { DataTable, Pagination, ProgressBar, type Column } from '../components/data'
import { Card, Toolbar } from '../components/layout'
import { Tag, type Tone } from '../components/tags'

type Status = 'Breached' | 'Critical' | 'Warning' | 'OK'
const color: Record<Status, string> = { Breached: 'var(--status-breached)', Critical: 'var(--status-severe)', Warning: 'var(--status-warning)', OK: 'var(--status-ok)' }
const tone: Record<Status, Tone> = { Breached: 'red', Critical: 'orange', Warning: 'yellow', OK: 'green' }
const days = [[14, 11, 11, 19], [8, 10, 6, 8], [4, 4, 3, 3], [13, 12, 7, 5], [4, 4, 6, 6], [0, 0, 0, 6], [16, 13, 11, 14], [7, 8, 7, 6], [15, 12, 13, 12], [9, 8, 6, 7], [16, 13, 11, 13], [9, 11, 6, 6], [14, 11, 14, 17], [5, 3, 2, 2]]
const order: Status[] = ['Breached', 'Critical', 'Warning', 'OK']
const series: Series[] = [...order].reverse().map(s => ({ name: s, color: color[s], values: days.map(d => d[order.indexOf(s)]) }))

type Row = { name: string; key: string; status: Status; compliance: string; budget: number; good: string; bad: string; alerts: number; dot?: string }
const rows: Row[] = [
  { name: 'Checkout latency P95 < 500 ms', key: 'operation : POST /api/v2/orders', compliance: '98.2%', status: 'Critical', budget: 94, good: '128K', bad: '734', alerts: 2, dot: 'var(--status-critical)' }, { name: 'API availability 99.9%', key: 'service : blueptints-sink', compliance: '99.4%', status: 'Warning', budget: 47, good: '188K', bad: '1K', alerts: 1, dot: 'var(--status-warning)' },
  { name: 'Error rate < 1%', key: 'service : blueptints-sink', compliance: '96.1%', status: 'Breached', budget: 18, good: '7K', bad: '494', alerts: 1 }, { name: 'Queue consume latency < 2 s', key: 'operation : sqs.receive', compliance: '99.9%', status: 'OK', budget: 94, good: '23K', bad: '344', alerts: 0 }, { name: 'Cache hit time < 5 ms', key: 'db.system : redis', compliance: '99.1%', status: 'Warning', budget: 47, good: '120K', bad: '320', alerts: 0 },
]
const columns: Column<Row>[] = [
  { key: 'name', header: 'Name', width: 200, render: r => <span className="truncate" title={r.name}>{r.name}</span> }, { key: 'kv', header: 'Key: Value', width: 200, render: r => <Tag tone="blue">{r.key}</Tag> },
  { key: 'status', header: 'Status', width: 90, render: r => <Tag tone={tone[r.status]}>{r.status}</Tag> }, { key: 'comp', header: 'Compliance', width: 90, render: r => r.compliance },
  { key: 'budget', header: 'Remaining budget', width: 140, render: r => <span className="row"><ProgressBar label="Remaining budget" value={r.budget} color={r.budget > 50 ? 'var(--status-ok)' : 'var(--status-none)'} />{r.budget}%</span> },
  { key: 'good', header: 'Good events', align: 'right', width: 100, render: r => r.good }, { key: 'bad', header: 'Bad events', align: 'right', width: 90, render: r => r.bad },
  { key: 'alerts', header: 'Alerts', width: 70, render: r => r.alerts ? <span className="alerts"><CircleAlert size={14} aria-hidden />{r.alerts}</span> : '-' },
  { key: 'time', header: 'Timeline', width: 80, render: r => r.dot && <span className="dot is-large" style={{ background: r.dot }} /> },
]
export function Slo() {
  const [q, setQ] = useState(''), [n, setN] = useState<'5' | '3'>('5'), [status, setStatus] = useState<'All' | Status>('All')
  const legend = useLegend(series)
  const shown = rows.filter(r => (status === 'All' || r.status === status) && `${r.name} ${r.key} ${r.status}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, +n)
  return (
    <>
      <Card header={<Title info>Statuses over time</Title>} actions={<IconButton icon={MoreVertical} label="Chart actions" />}>
        <TimeChart label="SLO statuses per day" type="bar" series={legend.visible} categories={days.map((_, i) => `Dec ${i + 4}`)} xTicks={[]} yTicks={[0, 20, 40, 60].map(at => ({ at, label: String(at) }))} yMax={60} height={220} />
        <Legend items={[...series].reverse()} {...legend} onAll={undefined} />
      </Card>
      <Card flush>
        <Toolbar end={<><span>SLO status</span><Select variant="field" label="SLO status" value={status} options={['All', ...order]} onChange={setStatus} /><Button variant="link" icon={Columns3}>Manage columns</Button></>}>
          <span>Top</span><Select variant="field" label="Rows" value={n} options={['5', '3']} onChange={setN} /><Title info>View mode</Title><Select variant="field" label="View mode" value="Primary" options={['Primary']} /><SearchInput value={q} onChange={setQ} placeholder="Search" width={180} />
        </Toolbar>
        <DataTable label="SLOs" columns={columns} rows={shown} rowKey={r => r.name} minWidth={1060} empty="No SLOs match your search" />
        <Pagination text={`${shown.length ? 1 : 0}-${shown.length} of 20`} page={1} pages={1} onPage={() => {}} />
        <div className="card-footer"><Button variant="link" icon={Maximize2}>Expand</Button></div>
      </Card>
    </>
  )
}
