import { useState } from 'react'
import { TrendingUp } from 'lucide-react'
import { HorizontalBars, Legend, TimeChart, useLegend, type Series } from '../components/charts'
import { Button, SearchInput, Select, Title } from '../components/controls'
import { DataTable, type Column } from '../components/data'
import { FilterBar } from '../components/FilterBar'
import { Card, Grid, Panel, Toolbar } from '../components/layout'
import { Count, MethodTag } from '../components/tags'
import { DEPLOY, HEALTH_STRIP, TIME, TRANSACTIONS, align, shift, ticks } from '../data/shared'

const TOP = ['Top 5', 'Top 3'] as const
/** The same five transactions in every chart, the bars and the table. */
const TX = TRANSACTIONS
type Top = (typeof TOP)[number]
const top = <T,>(v: Top, list: T[]) => list.slice(0, v === 'Top 5' ? 5 : 3)
// Throughput dips, latency and errors rise in the warning (07:04:12–07:05, right after the deploy) and critical (07:05–07:07) minutes.
const drawn = [2.2, 2.4, 2.5, 2.6, 2.8, 3.1, 3.1, 2.9, 3, 2.9, 3.1, 3.5, 3.9, 3.8, 3.6, 3.5, 2.9]
const wave = align(drawn, .75), slow = align(drawn.map(v => v * .8), 1.9), failing = align(drawn, 2.2)
const throughput: Series[] = ([[.7, 1], [.5, .95], [-.2, .95], [-.3, .75], [-.3, .6]] as const)
  .map(([by, k], i) => ({ name: TX[i], color: `var(--series-${i + 1})`, values: shift(wave, by, k) }))
const latencyBase: Series[] = TX.map((name, i) => ({ name, color: `var(--series-${i + 1})`, values: i === 4 ? align([5, 4.6, 4.4, 4.5, 4.7, 5.3, 5.2, 5.4, 6.8, 6.5, 7, 6, 6.2, 6.6, 6.4, 5.8, 4.6], 1.45, { cap: 8 }) : shift(slow, .2 - i * .35, 1) }))
const errors: Series[] = ['pink-600', 'pink-400', 'pink-500', 'red-400', 'red-300'].map((c, i) => ({ name: TX[i], color: `var(--c-${c})`, values: i === 2 ? align([.14, .12, .11, .11, .12, .15, .15, .14, .2, .19, .21, .16, .19, .19, .18, .17, .12], 1.9, { cap: .29 }) : shift(failing, .02 - i * .018, .04) }))
const percentiles = { P99: 1.15, P95: 1, P75: .8, Avg: .6 }
const spend = [68.01, 11.99, 9.03, 4.97, 2.69].map((value, i) => ({ name: TX[[1, 0, 4, 3, 2][i]], value, color: `var(--c-cyan-${[800, 700, 500, 400, 400][i]})` }))

type Row = { name: string; method?: 'Get' | 'Post'; requests: string; rate: string; p95: string; avg: string; spent: string }
// Same columns as the live Transactions table; made-up values that match the charts above.
const rows: Row[] = [
  { name: TX[0], method: 'Get', requests: '48.2K', rate: '0.4%', p95: '6.1ms', avg: '2.4ms', spent: '1.9m' },
  { name: TX[1], method: 'Post', requests: '21.7K', rate: '2.1%', p95: '9.8ms', avg: '4.2ms', spent: '2.3m' },
  { name: TX[2], method: 'Get', requests: '17.4K', rate: '0.2%', p95: '4.6ms', avg: '1.8ms', spent: '31.3s' },
  { name: TX[3], requests: '9.1K', rate: '1.2%', p95: '7.4ms', avg: '3.1ms', spent: '28.2s' },
  { name: TX[4], requests: '6.3K', rate: '0%', p95: '3.9ms', avg: '1.4ms', spent: '8.8s' },
]
const columns: Column<Row>[] = [
  { key: 'name', header: 'Name', render: r => <span className="truncate" title={r.name}>{r.name}</span> },
  { key: 'method', header: 'Method', render: r => r.method ? <MethodTag method={r.method} /> : '—' },
  { key: 'requests', header: 'Total requests', align: 'right', render: r => r.requests },
  { key: 'rate', header: 'Errors rate', align: 'right', render: r => r.rate },
  { key: 'p95', header: 'P95 latency', align: 'right', render: r => r.p95 },
  { key: 'avg', header: 'Avg latency', align: 'right', render: r => r.avg },
  { key: 'spent', header: 'Total time spent', align: 'right', render: r => r.spent },
]
export function Transactions() {
  const [q, setQ] = useState('')
  const [lt, setLt] = useState<Top>('Top 5'), [et, setEt] = useState<Top>('Top 5'), [p, setP] = useState<keyof typeof percentiles>('P95')
  const t = useLegend(throughput), l = useLegend(latencyBase), e = useLegend(errors)
  const lat = top(lt, l.visible).map(s => ({ ...s, values: shift(s.values, 0, percentiles[p]) }))
  return (
    <Panel>
      <FilterBar />
      <Grid min={340} pairs>
        <Card header={<Title>Throughput</Title>}>
          <TimeChart label="Throughput by transaction" series={t.visible} xTicks={TIME} yTicks={ticks({ '1k': 1, '2k': 2, '3k': 3, '4k': 4, '5k': 5, '6k': 6 })} yMin={1} yMax={6} deployAt={DEPLOY} health={HEALTH_STRIP} format={v => `${v.toFixed(2)}K req/min`} />
          <Legend items={throughput} {...t} />
        </Card>
        <Card header={<><Title>Latency</Title><Select label="Latency rows" value={lt} options={TOP} onChange={setLt} /><Select label="Percentile" value={p} options={['P99', 'P95', 'P75', 'Avg']} onChange={setP} /></>}>
          <TimeChart label="Latency by transaction" series={lat} xTicks={TIME} yTicks={ticks({ '0ms': 0, '2.5ms': 2.5, '5ms': 5, '7.5ms': 7.5, '10ms': 10 })} yMax={10} deployAt={DEPLOY} health={HEALTH_STRIP} format={v => `${v.toFixed(1)}ms`} />
          <Legend items={top(lt, latencyBase)} {...l} onAll={undefined} />
        </Card>
        <Card header={<Select label="Metric" value="Error rate" options={['Error rate']} />} actions={<Select label="Error rate rows" value={et} options={TOP} onChange={setEt} />}>
          <TimeChart label="Error rate by transaction" series={top(et, e.visible)} xTicks={TIME} yTicks={ticks({ '0/s': 0, '0.1/s': .1, '0.2/s': .2, '0.3/s': .3 })} yMax={.3} deployAt={DEPLOY} health={HEALTH_STRIP} format={v => `${v.toFixed(2)}/s`} />
          <Legend items={top(et, errors)} {...e} onAll={undefined} />
        </Card>
        <Card header={<><Title info>Top 5 time consuming transactions</Title><Select label="Time shown as" value="Total" options={['Total']} /></>}>
          <HorizontalBars rows={spend} />
          <Legend items={spend.slice(0, 1)} />
        </Card>
      </Grid>
      <Card flush>
        <Toolbar end={<Button variant="link" icon={TrendingUp}>Compared mode</Button>}><Title>Transactions</Title><Count>{rows.length}</Count><SearchInput value={q} onChange={setQ} placeholder="Search table" width={320} /></Toolbar>
        <DataTable label="Transactions" columns={columns} rows={rows.filter(r => `${r.name} ${r.method ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()))} rowKey={r => r.name} minWidth={720} empty="No transactions match your search" />
      </Card>
    </Panel>
  )
}
