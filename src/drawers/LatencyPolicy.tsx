import { useState } from 'react'
import { Columns2, TrendingUp } from 'lucide-react'
import { Legend, TimeChart, useLegend, type Series } from '../components/charts'
import { Button, SearchInput, Select, Title } from '../components/controls'
import { DataTable, type Column } from '../components/data'
import { DrawerHeader, Stat, useDrawer, type DrawerTab } from '../components/Drawer'
import { Card, Grid, Toolbar } from '../components/layout'
import { Count, MethodTag, Tag } from '../components/tags'
import { DEPLOY, TIME, shift, ticks, HEALTH_STRIP } from '../data/shared'

const POLICY = 'Health Policy · Average Latency Above 450us'
type Tx = { name: string; method?: 'Post'; p95: string; errors: number; rate: string; spent: string; color: string }
// Names, values and colours from the Make file's latency drawer.
const txs: Tx[] = [
  { name: 'POST/kom.coralogix.prompt.parser.v1.MetricToLabelExtractionService', method: 'Post', p95: '450 µs', errors: 2, rate: '2%', spent: '922 ms', color: 'var(--c-red-400)' },
  { name: 'POST/Sequelize SELECT', method: 'Post', p95: '423 µs', errors: 0, rate: '0%', spent: '423 ms', color: 'var(--c-cyan-500)' },
  { name: 'api/v1/load-services', p95: '154 ms', errors: 0, rate: '0%', spent: '154 ms', color: 'var(--c-cyan-400)' },
  { name: 'com.coralogix.prompt.parser.v1.MetricToLabelExtractionService', p95: '100 µs', errors: 0, rate: '0%', spent: '877 ms', color: 'var(--c-cyan-700)' },
  { name: 'grpc.com.coralogix.catalog.v1.ServiceCatalogService/GetServicesColumnsStream', p95: '50 µs', errors: 12, rate: '12%', spent: '798 ms', color: 'var(--c-grey-500)' },
]
const flat = [150, 152, 154, 155, 153, 152, 151, 150, 149, 148, 147, 146, 145, 144, 143, 142]
const lines: Series[] = txs.map((t, i) => ({
  name: t.name, color: t.color,
  values: i === 0 ? [100, 102, 104, 103, 101, 98, 450, 120, 118, 116, 114, 112, 110, 108, 106, 104] : shift(flat, 20 + i * 12),
}))
const threshold: Series = { name: 'Critical', color: 'var(--status-critical)', dashed: true, values: flat.map(() => 450) }
const columns: Column<Tx>[] = [
  { key: 'name', header: 'Name', width: 300, render: r => <span className="truncate" title={r.name}>{r.name}</span> },
  { key: 'method', header: 'Method', width: 90, render: r => r.method ? <MethodTag method={r.method} /> : 'N/A' },
  { key: 'p95', header: 'P95', width: 80, render: r => <span className="nowrap">{r.p95}</span> },
  { key: 'total', header: 'Total transactions', align: 'right', width: 130, render: () => '460' },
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
          <TimeChart label="Latency by transaction" series={[threshold, ...shown]} xTicks={TIME} health={HEALTH_STRIP} yTicks={ticks({ '0': 0, '225µs': 225, '450µs': 450 })} yMax={480} deployAt={DEPLOY} format={v => `${v} µs`} />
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
  { name: '[Root] POST/com.coralogix.promqlparser.v1.MetricToLabelExtractionService', root: true, count: 922, rate: '2%', ms: 922 },
  { name: 'com.coralogix.promqlparser.v1.MetricToLabelExtractionService/Extract', count: 423, rate: '0%', ms: 423 },
  { name: 'grpc.com.coralogix.catalog.v1.ServiceCatalogService/GetServicesColumnsStream', count: 154, rate: '12%', ms: 154 },
]
const segColumns: Column<Seg>[] = [
  { key: 'name', header: 'Name', width: 260, render: r => <span className="truncate" title={r.name}>{r.name}</span> },
  { key: 'method', header: 'Method', width: 130, render: r => r.root ? <Tag tone="purple">Root transaction</Tag> : <MethodTag method="Post" /> },
  { key: 'count', header: 'Count', align: 'right', width: 70, render: r => r.count },
  { key: 'avg', header: 'Avg. per transaction', align: 'right', width: 120, render: r => r.count },
  { key: 'rate', header: 'Errors rate', align: 'right', width: 90, render: r => r.rate },
  { key: 'p95', header: 'P95', align: 'right', width: 70, render: r => r.count },
  { key: 'avgt', header: 'Avg. time', align: 'right', width: 80, render: r => r.count },
  { key: 'spent', header: 'Total time spent', align: 'right', width: 110, render: r => `${r.ms} ms` },
]
const latency: Series[] = [
  { name: 'Errors', label: '437 Errors', color: 'var(--status-critical)', values: [.9, .9, .9, .9, .9, .9, .9] },
  { name: 'Success', label: '437 Success', color: 'var(--c-blue-400)', values: [2.5, 2.5, 2.5, 2.5, 2.5, 2.5, 2.5] },
]
const segLines: Series[] = ['red-600', 'red-400', 'red-300', 'red-500'].map((c, i) => ({ name: ['[Root] POST/…', 'com.coralogix…', 'grpc.com.coral…', '[[Series Name]]'][i], color: `var(--c-${c})`, values: shift([55, 55.5, 56, 56, 55.5, 55, 55, 55.5, 56, 55.5, 55, 55], -i * 1.2) }))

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
          <div className="chart-with-side is-narrow">
            <TimeChart label="Transaction latency" type="bar" series={latency} xTicks={TIME} health={HEALTH_STRIP} yTicks={ticks({ '1k': 1, '2k': 2, '3k': 3, '4k': 4 })} yMax={4} format={v => `${v}k`} />
            <Legend vertical items={[...latency].reverse()} />
          </div>
        </Card>
        <Card header={<Title info>Error rate</Title>} actions={<><Select label="Segments shown" value="All" options={['All']} /><span>of 10</span></>}>
          <div className="chart-with-side is-narrow">
            <TimeChart label="Error rate by segment" series={l.visible} xTicks={TIME} health={HEALTH_STRIP} yTicks={ticks({ '50%': 50, '75%': 75, '100%': 100 })} yMin={45} yMax={100} format={v => `${v.toFixed(1)}%`} />
            <Legend vertical title="Segments" items={segLines} {...l} onAll={undefined} />
          </div>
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
