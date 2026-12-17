import { useState } from 'react'
import { TrendingUp } from 'lucide-react'
import { HorizontalBars, Legend, TimeChart, useLegend, type Series } from '../components/charts'
import { Button, SearchInput, Select, Title } from '../components/controls'
import { DataTable, type Column } from '../components/data'
import { FilterBar } from '../components/FilterBar'
import { Card, Grid, Panel, Toolbar } from '../components/layout'
import { Count, MethodTag, Tag } from '../components/tags'
import { DEPLOY, HEALTH_STRIP, TIME, align, shift, ticks } from '../data/shared'

const TOP = ['Top 5', 'Top 3'] as const
type Top = (typeof TOP)[number]
const top = <T,>(v: Top, list: T[]) => list.slice(0, v === 'Top 5' ? 5 : 3)
// Throughput dips, latency and errors rise in the warning (07:04:12–07:05, right after the deploy) and critical (07:05–07:07) minutes.
const drawn = [2.2, 2.4, 2.5, 2.6, 2.8, 3.1, 3.1, 2.9, 3, 2.9, 3.1, 3.5, 3.9, 3.8, 3.6, 3.5, 2.9]
const wave = align(drawn, .75), slow = align(drawn.map(v => v * .8), 1.9), failing = align(drawn, 2.2)
const throughput: Series[] = [['Redis Get', 'green-500', .7, 1], ['Redis Get (2)', 'magenta-500', .5, .95], ['Billing/Process', 'blue-500', -.2, .95], ['Redis Get (3)', 'cyan-500', -.3, .75], ['MySQL Find', 'cyan-800', -.3, .6]]
  .map(([name, c, by, k]) => ({ name: name as string, label: (name as string).replace(/ \(\d\)/, ''), color: `var(--c-${c})`, values: shift(wave, by as number, k as number) }))
const latencyBase: Series[] = ['green-500', 'cyan-500', 'blue-500', 'purple-600', 'orange-300'].map((c, i) => ({ name: `Transaction ${i + 1}`, color: `var(--c-${c})`, values: i === 4 ? align([5, 4.6, 4.4, 4.5, 4.7, 5.3, 5.2, 5.4, 6.8, 6.5, 7, 6, 6.2, 6.6, 6.4, 5.8, 4.6], 1.45, { cap: 8 }) : shift(slow, .2 - i * .35, 1) }))
const errors: Series[] = ['pink-400', 'red-300', 'red-500', 'red-400', 'pink-600'].map((c, i) => ({ name: `Transaction ${i + 1}`, color: `var(--c-${c})`, values: i === 2 ? align([.14, .12, .11, .11, .12, .15, .15, .14, .2, .19, .21, .16, .19, .19, .18, .17, .12], 1.9, { cap: .29 }) : shift(failing, .02 - i * .018, .04) }))
const percentiles = { P99: 1.15, P95: 1, P75: .8, Avg: .6 }
const spend = [['hipstershop.productcatalogservice/getproduct', 68.01, 800], ['', 11.99, 700], ['', 9.03, 500], ['', 4.97, 400], ['', 2.69, 400]].map(([n, value, c], i) => ({ name: (n as string) || `Transaction ${i + 1}`, value: value as number, color: `var(--c-cyan-${c})` }))

type Row = { name: string; method?: 'Post'; kind: 'Endpoints' | 'Internal'; ms: number; errors: number; rate: string }
const rows: Row[] = [
  { name: 'api/v1/…', kind: 'Endpoints', ms: 154, errors: 0, rate: '0%' }, { name: 'com.c…', kind: 'Endpoints', ms: 877, errors: 0, rate: '0%' },
  { name: 'grpc.c…', kind: 'Endpoints', ms: 798, errors: 12, rate: '12%' }, { name: 'POST/…', method: 'Post', kind: 'Internal', ms: 922, errors: 2, rate: '2%' },
  { name: 'POST/…', method: 'Post', kind: 'Internal', ms: 423, errors: 0, rate: '0%' },
]
const columns: Column<Row>[] = [
  { key: 'name', header: '', render: r => r.name }, { key: 'method', header: '', render: r => r.method ? <MethodTag method={r.method} /> : 'N/A' },
  { key: 'kind', header: '', render: r => <Tag>{r.kind}</Tag> }, { key: 'a', header: '', align: 'right', render: r => `${r.ms} ms` },
  { key: 'b', header: '', align: 'right', render: r => r.ms }, { key: 'c', header: '', align: 'right', render: r => r.errors },
  { key: 'd', header: '', align: 'right', render: r => r.rate }, { key: 'e', header: '', align: 'right', render: r => `${r.ms} ms` },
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
          <TimeChart label="Throughput by transaction" series={t.visible} xTicks={TIME} yTicks={ticks({ '1k': 1, '2k': 2, '3k': 3, '4k': 4, '5k': 5, '6k': 6 })} yMin={1} yMax={6} deployAt={DEPLOY} health={HEALTH_STRIP} format={v => `${v.toFixed(2)}K req/min`} height={190} />
          <Legend items={throughput} {...t} />
        </Card>
        <Card header={<><Title>Latency</Title><Select label="Latency rows" value={lt} options={TOP} onChange={setLt} /><Select label="Percentile" value={p} options={['P99', 'P95', 'P75', 'Avg']} onChange={setP} /></>}>
          <TimeChart label="Latency by transaction" series={lat} xTicks={TIME} yTicks={ticks({ '0ms': 0, '2.5ms': 2.5, '5ms': 5, '7.5ms': 7.5, '10ms': 10 })} yMax={10} deployAt={DEPLOY} health={HEALTH_STRIP} format={v => `${v.toFixed(1)}ms`} height={190} />
          <Legend items={top(lt, latencyBase)} {...l} onAll={undefined} />
        </Card>
        <Card header={<Select label="Metric" value="Error rate" options={['Error rate']} />} actions={<Select label="Error rate rows" value={et} options={TOP} onChange={setEt} />}>
          <TimeChart label="Error rate by transaction" series={top(et, e.visible)} xTicks={TIME} yTicks={ticks({ '0/s': 0, '0.1/s': .1, '0.2/s': .2, '0.3/s': .3 })} yMax={.3} deployAt={DEPLOY} health={HEALTH_STRIP} format={v => `${v.toFixed(2)}/s`} height={190} />
          <Legend items={top(et, errors)} {...e} onAll={undefined} />
        </Card>
        <Card header={<><Title info>Top 5 time consuming transactions</Title><Select label="Time shown as" value="Total" options={['Total']} /></>}>
          <HorizontalBars rows={spend} />
          <Legend items={spend.slice(0, 1)} />
        </Card>
      </Grid>
      <Card flush>
        <Toolbar end={<Button variant="link" icon={TrendingUp}>Compared mode</Button>}><Title>Transactions</Title><Count>5</Count><SearchInput value={q} onChange={setQ} placeholder="Search table" width={320} /></Toolbar>
        <DataTable label="Transactions" hideHeader columns={columns} rows={rows.filter(r => `${r.name} ${r.method ?? ''} ${r.kind}`.toLowerCase().includes(q.trim().toLowerCase()))} rowKey={(_, i) => i} minWidth={720} empty="No transactions match your search" />
      </Card>
    </Panel>
  )
}
