import { useState } from 'react'
import { Columns2, TrendingUp } from 'lucide-react'
import { Legend, TimeChart, useLegend, type Series } from '../components/charts'
import { Button, SearchInput, Select, Title } from '../components/controls'
import { DataTable, type Column } from '../components/data'
import { DrawerHeader, Stat, useDrawer, type DrawerTab } from '../components/Drawer'
import { Card, Grid, Toolbar } from '../components/layout'
import { Count, MethodTag, Tag } from '../components/tags'
import { DEPLOY, ROLLBACK, TIME, ticks, HEALTH_STRIP, curve, secs } from '../data/shared'

const POLICY = 'Health Policy · P95 Latency Above 5s'
type Tx = { name: string; method?: 'Post' | 'Get'; p95: string; errors: number; rate: string; spent: string; color: string; total: string }
// The service's transactions in the incident: the ones that read through Redis (orders, catalog) break the 5s policy.
const txs: Tx[] = [
  { name: 'GET /api/v2/orders', method: 'Get', p95: '9.6s', total: '25.1K', errors: 778, rate: '3.1%', spent: '8.4h', color: 'var(--c-red-400)' },
  { name: 'GET /api/v2/catalog', method: 'Get', p95: '7.8s', total: '9.1K', errors: 218, rate: '2.4%', spent: '2.3h', color: 'var(--c-orange-400)' },
  { name: 'POST /api/v2/checkout', method: 'Post', p95: '3.1s', total: '11.3K', errors: 45, rate: '0.4%', spent: '1.3h', color: 'var(--c-cyan-500)' },
  { name: 'Billing/Process', p95: '600ms', total: '4.8K', errors: 0, rate: '0%', spent: '5m', color: 'var(--c-cyan-700)' },
  { name: 'MySQL Find', p95: '400ms', total: '3.3K', errors: 0, rate: '0%', spent: '2.1m', color: 'var(--c-grey-500)' },
]
const lines: Series[] = txs.map((t, i) => ({
  name: t.name, color: t.color,
  values: curve({ base: [0.006, 0.0046, 0.0098, 0.0074, 0.0039][i], peak: [9.6, 7.8, 3.1, 0.6, 0.4][i], seed: i + 2, noise: 0.05, digits: 3 }),
}))
const threshold: Series = { name: 'Critical', color: 'var(--status-critical)', dashed: true, values: lines[0].values.map(() => 5) }
const columns: Column<Tx>[] = [
  { key: 'name', header: 'Name', width: 300, render: r => <span className="truncate" title={r.name}>{r.name}</span> },
  { key: 'method', header: 'Method', width: 90, render: r => r.method ? <MethodTag method={r.method} /> : 'N/A' },
  { key: 'p95', header: 'P95', width: 80, render: r => <span className="nowrap">{r.p95}</span> },
  { key: 'total', header: 'Total transactions', align: 'right', width: 130, render: r => r.total },
  { key: 'errors', header: 'Total errors', align: 'right', width: 100, render: r => r.errors },
  { key: 'rate', header: 'Errors rate', align: 'right', width: 100, render: r => r.rate },
  { key: 'spent', header: 'Total time spent', align: 'right', width: 120, render: r => r.spent },
]

/** Opened from a P95 Latency dot in the Health timeline. Clicking a transaction opens its segments in a second drawer tab. */
export function LatencyPolicy() {
  const { openTab } = useDrawer()
  return <Policy onPick={tx => openTab(segmentTab(tx))} />
}
const segmentTab = (tx: Tx): DrawerTab => ({ id: `segment-${tx.name}`, title: tx.name.length > 40 ? `${tx.name.slice(0, 40)}…` : tx.name, body: <Segment tx={tx} /> })

function Policy({ onPick }: { onPick: (t: Tx) => void }) {
  const [top, setTop] = useState<'Top 5' | 'Top 3'>('Top 5'), [q, setQ] = useState('')
  const legend = useLegend(lines)
  const shown = legend.visible.filter(s => lines.indexOf(s) < (top === 'Top 5' ? 5 : 3))
  return (
    <>
      <DrawerHeader title={POLICY} />
      <div className="drawer-body">
        <Card header={<Title>Transactions</Title>} actions={<Select label="Transactions shown" value={top} options={['Top 5', 'Top 3']} onChange={setTop} />}>
          <TimeChart label="Latency by transaction" series={[threshold, ...shown]} xTicks={TIME} health={HEALTH_STRIP} yTicks={ticks({ '0': 0, '5s': 5, '10s': 10 })} yMax={11} deployAt={DEPLOY} rollbackAt={ROLLBACK} format={secs} />
          <Legend items={lines.slice(0, top === 'Top 5' ? 5 : 3).map(s => ({ ...s, label: s.name.length > 52 ? `${s.name.slice(0, 52)}…` : s.name }))} {...legend} />
        </Card>
        <Card flush>
          <Toolbar end={<Button variant="link" icon={TrendingUp}>Compared mode</Button>}><Title>Transactions</Title><Count>54</Count><SearchInput value={q} onChange={setQ} placeholder="Search table" width={260} /></Toolbar>
          <DataTable label="Transactions" columns={columns} rows={txs.filter(t => t.name.toLowerCase().includes(q.trim().toLowerCase()))} rowKey={r => r.name} minWidth={900}
            onRowClick={onPick} rowLabel={r => `Open segments of ${r.name}`} empty="No transactions match your search" />
        </Card>
      </div>
    </>
  )
}

type Seg = { name: string; root?: boolean; count: number; rate: string; ms: number }
const segs: Seg[] = [
  { name: '[Root] POST /api/v2/checkout', root: true, count: 922, rate: '2%', ms: 922 },
  { name: 'Billing/Process', count: 423, rate: '0%', ms: 423 },
  { name: 'MySQL Find', count: 154, rate: '12%', ms: 154 },
]
const segColumns: Column<Seg>[] = [
  { key: 'name', header: 'Name', width: 260, render: r => <span className="truncate" title={r.name}>{r.name}</span> },
  { key: 'method', header: 'Method', width: 130, render: r => r.root ? <Tag tone="purple">Root transaction</Tag> : <MethodTag method="Post" /> },
  { key: 'count', header: 'Count', align: 'right', width: 70, render: r => r.count },
  { key: 'avg', header: 'Avg. per transaction', align: 'right', width: 120, render: r => r.count },
  { key: 'rate', header: 'Errors rate', align: 'right', width: 90, render: r => r.rate },
  { key: 'p95', header: 'P95', align: 'right', width: 70, render: r => r.count },
  { key: 'avgt', header: 'Avg. time', align: 'right', width: 80, render: r => r.count },
  { key: 'spent', header: 'Total time spent', align: 'right', width: 110, render: r => `${r.ms}ms` },
]
// One bar per minute, 07:00–07:14. Errors rise with the 07:04 deploy and fall back after 07:07. Colours as the Throughput chart: errors pink-red, success blue.
const segErrors = [0.1, 0.1, 0.2, 0.1, 0.6, 1.4, 1.2, 0.3, 0.1, 0.1, 0.2, 0.1, 0.1, 0.2, 0.1]
const segSuccess = [2.6, 2.4, 2.8, 2.7, 2.3, 1.6, 1.9, 2.6, 2.9, 2.7, 2.5, 2.8, 2.6, 2.4, 2.7]
const sum = (v: number[]) => Math.round(v.reduce((a, b) => a + b, 0) * 1000)
const latency: Series[] = [
  { name: 'Errors', label: `${sum(segErrors).toLocaleString('en-US')} Errors`, color: 'var(--c-pink-400)', values: segErrors },
  { name: 'Success', label: `${sum(segSuccess).toLocaleString('en-US')} Success`, color: 'var(--c-blue-400)', values: segSuccess },
]
// Error rate per segment, one point per minute: low before the deploy, peaking 07:05–07:06, back down by 07:08.
const segShape = [52, 53, 52, 54, 63, 84, 79, 61, 55, 53, 52, 54, 53, 52, 53]
const segLines: Series[] = ['red-600', 'red-400', 'red-300', 'red-500'].map((c, i) => ({ name: ['[Root] POST /api/v2/checkout', 'Billing/Process', 'MySQL Find', 'Redis Get'][i], color: `var(--c-${c})`, values: segShape.map((v, k) => +(v - i * 3 - (k > 3 && k < 8 ? i * 4 : 0)).toFixed(1)) }))

/** The Make file's "top 5 transaction segment" view. The values are the Make file's, including "Errors rate 18.3ms". */
function Segment({ tx }: { tx: Tx }) {
  const [q, setQ] = useState('')
  const l = useLegend(segLines)
  return (
    <>
      <DrawerHeader title={<span title={tx.name}>{tx.name.length > 60 ? `${tx.name.slice(0, 60)}…` : tx.name}</span>}>
        <div className="row"><Stat name="Count"><Count>204</Count></Stat><Stat name="Avg time"><Count>18.3ms</Count></Stat><Stat name="P95"><Count>195ms</Count></Stat><Stat name="Errors rate"><Tag tone="red">18.3ms</Tag></Stat></div>
      </DrawerHeader>
      <div className="drawer-body">
        {/* The two charts sit next to each other, and stack when the drawer is narrow. */}
        <Grid min={420} pairs>
        <Card header={<Title info>Transaction latency</Title>}>
          <TimeChart label="Transaction latency" type="bar" series={latency} xTicks={TIME} health={HEALTH_STRIP} yTicks={ticks({ '1k': 1, '2k': 2, '3k': 3, '4k': 4 })} yMax={4} deployAt={DEPLOY} rollbackAt={ROLLBACK} format={v => `${v}k`} />
          <Legend items={[...latency].reverse()} />
        </Card>
        <Card header={<Title info>Error rate</Title>} actions={<><Select label="Segments shown" value="All" options={['All']} /><span>of 10</span></>}>
          <TimeChart label="Error rate by segment" series={l.visible} xTicks={TIME} health={HEALTH_STRIP} yTicks={ticks({ '50%': 50, '75%': 75, '100%': 100 })} yMin={40} yMax={100} deployAt={DEPLOY} rollbackAt={ROLLBACK} format={v => `${v.toFixed(1)}%`} />
          <Legend items={segLines} {...l} onAll={undefined} />
        </Card>
        </Grid>
        <Card flush>
          <Toolbar end={<Button variant="link" icon={Columns2}>Manage columns</Button>}><Title info>Segments</Title><Count>345</Count><SearchInput value={q} onChange={setQ} placeholder="Search table" width={260} /></Toolbar>
          <DataTable label="Segments" columns={segColumns} rows={segs.filter(s => s.name.toLowerCase().includes(q.trim().toLowerCase()))} rowKey={r => r.name} minWidth={900} empty="No segments match your search" />
        </Card>
      </div>
    </>
  )
}
