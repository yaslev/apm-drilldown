import { useState } from 'react'
import { Columns2, Hash, Maximize, MoreVertical, Percent, TrendingUp } from 'lucide-react'
import { Legend, TimeChart, useLegend, type Series } from '../components/charts'
import { Button, IconButton, SearchInput, SegmentedControl, Select, Title } from '../components/controls'
import { DataTable, type Column } from '../components/data'
import { FilterBar } from '../components/FilterBar'
import { Card, Grid, Panel, Toolbar } from '../components/layout'
import { Count, MethodTag } from '../components/tags'
import { DEPLOY, HEALTH_STRIP, TIME, align, shift, ticks } from '../data/shared'

const colors = ['green-500', 'cyan-500', 'blue-500', 'purple-600', 'magenta-500', 'pink-400', 'orange-300', 'yellow-400']
// The Make file shows unfilled template names, cut off, for every series.
const label = '{{me… → {{serie…'
const shares = [
  [.6, .7, .8, .9, 1.1, 1.3, 1.2, 1.2, 1.4, 1.6, 1.5, .9], [.3, .3, .3, .4, .5, .4, .4, .4, .5, .3, .3, .3], [.4, .3, .4, .5, .4, .4, .4, .6, .9, .7, .6, .5], [.4, .3, .3, .3, .4, .3, .3, .5, .5, .5, .4, .3],
  [.7, .3, .3, .3, .4, .3, .5, .6, .4, .5, .4, .3], [.5, .4, .3, .4, .6, 1.4, 1.2, .4, .4, .3, .4, .3], [.3, .2, .3, .3, .3, .4, .6, .4, .3, .4, .3, .2], [1.6, .4, .3, .6, .3, .7, .7, .7, .4, .4, .4, .3],
]
export const consuming: Series[] = shares.map((values, i) => ({ name: `Series ${i + 1}`, label, color: `var(--c-${colors[i]})`, values }))
const wave = align([2.7, 2.9, 3, 3.3, 3.5, 3.6, 3.5, 3.6, 3.7, 4, 4, 3.2], 1.55)
const latency: Series[] = colors.map((c, i) => ({ name: `Series ${i + 1}`, label, color: `var(--c-${c})`, values: shift(wave, -i * .28, 1 - i * .04) }))
const percentiles = { P99: 1.2, P95: 1, P75: .8, Avg: .6 }
// External calls are retried in the critical minutes.
const totals = align([.1, 1.3, 3.4, 4.8, 1.2, 1.4, 4.8, 4.8, 4.8, .1, .8, .8, 0, .8, 0, .8, .8], 2.4, { bar: true, cap: 4.9 })
export const calls: Series[] = [['MySQL Find', 800, .2], ['Billing/Process', 700, .2], ['Redis Get (3)', 600, .2], ['Redis Get (2)', 500, .2], ['Redis Get', 400, .2]]
  .map(([name, c, k]) => ({ name: name as string, label: (name as string).replace(/ \(\d\)/, ''), color: c === 600 ? 'var(--c-blue-400)' : `var(--c-cyan-${c})`, values: totals.map(t => +(t * (k as number)).toFixed(2)) }))
const errors: Series[] = [{ name: 'hipstershop.ProductCatalogService/GetProduct', color: 'var(--status-critical)', values: align([2.4, 2.5, 2.35, 2.65, 2.65, 4.05, 3.1, 3, 3.2, 2.75, 2.7, 3, 3, 2.95], 1.6, { cap: 4.8 }) }]
const y5 = ticks({ y1: 1, y2: 2, y3: 3, y4: 4, y5: 5 })

type Row = { name: string; method?: 'Post'; ms: number }
const rows: Row[] = [
  { name: 'POST/com.coralogix.promqlparser.v1.MetricToLabelExtractionService/ExtractMetricToLabelDe…', method: 'Post', ms: 922 }, { name: 'POST/Sequelize SELECT', method: 'Post', ms: 423 }, { name: 'api/v1/load-services', ms: 154 },
  { name: 'com.coralogix.promqlparser.v1.MetricToLabelExtractionService/ExtractMetricToLabelDependen…', ms: 877 }, { name: 'grpc.com.coralogix.catalog.v1.ServiceCatalogService/GetServicesColumnsStream', ms: 798 },
]
const columns: Column<Row>[] = [
  { key: 'name', header: 'Name', render: r => r.name }, { key: 'method', header: 'Method', width: 90, render: r => r.method ? <MethodTag method={r.method} /> : 'N/A' },
  { key: 'p95', header: 'P95', align: 'right', width: 90, render: r => `${r.ms} ms` }, { key: 'total', header: 'Total external calls', align: 'right', width: 140, render: r => r.ms },
]
export function ExternalCalls() {
  const [q, setQ] = useState(''), [unit, setUnit] = useState<'%' | '#'>('%'), [p, setP] = useState<keyof typeof percentiles>('P95')
  const c = useLegend(consuming), l = useLegend(latency), x = useLegend(calls)
  const share = (v: number, i: number) => `${Math.round((v / c.visible.reduce((sum, s) => sum + s.values[i], 0)) * 100)}%`
  return (
    <>
      <Panel>
        <FilterBar />
        <Grid min={340} pairs>
          <Card header={<Title info>Time consuming</Title>} actions={<><Select label="Series shown" value="All" options={['All']} /><strong>of 10</strong><SegmentedControl label="Values shown as" value={unit} onChange={setUnit} segments={[{ value: '%', icon: Percent }, { value: '#', icon: Hash }]} iconOnly /><IconButton icon={Maximize} label="Expand" tone="accent" size={14} /><IconButton icon={MoreVertical} label="Time consuming actions" tone="accent" size={14} /></>}>
            <div className="chart-with-side is-narrow">
              <TimeChart label="Time consuming by series" type="area" stacked series={c.visible} xTicks={TIME} yTicks={[...y5, { at: 6, label: 'y6' }]} yMax={6} deployAt={DEPLOY} height={220} format={(v, i) => unit === '%' ? share(v, i) : v.toFixed(1)} />
              <Legend vertical title="Name" items={consuming} {...c} />
            </div>
          </Card>
          <Card header={<><Title>Latency</Title><Select label="Percentile" value={p} options={['P99', 'P95', 'P75', 'Avg']} onChange={setP} /></>} actions={<><Select label="Series shown" value="All" options={['All']} /><strong>of 10</strong><IconButton icon={Maximize} label="Expand" tone="accent" size={14} /><IconButton icon={MoreVertical} label="Latency actions" tone="accent" size={14} /></>}>
            <div className="chart-with-side is-narrow">
              <TimeChart label="External call latency" series={l.visible.map(s => ({ ...s, values: shift(s.values, 0, percentiles[p]) }))} xTicks={TIME} yTicks={ticks({ '2.5ms': 2.5, '5ms': 5, '7.5ms': 7.5 })} yMax={7.5} deployAt={DEPLOY} health={HEALTH_STRIP} height={220} format={v => `${v.toFixed(1)}ms`} />
              <Legend vertical title="Name" items={latency} {...l} />
            </div>
          </Card>
          <Card header={<Title>External calls</Title>}>
            <TimeChart label="External calls over time" type="bar" series={x.visible} xTicks={TIME} yTicks={y5} yMax={5} health={HEALTH_STRIP} height={200} />
            <Legend items={[...calls].reverse()} {...x} onAll={undefined} />
          </Card>
          <Card header={<Select label="Metric" value="Errors rate" options={['Errors rate']} />}>
            <TimeChart label="External call errors rate" type="area" series={errors} xTicks={TIME} yTicks={y5} yMin={1} yMax={5} deployAt={DEPLOY} height={200} />
            <Legend items={errors} />
          </Card>
        </Grid>
        <Card flush>
          <Toolbar end={<><Button variant="link" icon={TrendingUp}>Compared to 1 day ago</Button><Button variant="link" icon={Columns2}>Manage columns</Button></>}><Title>Top 5 time consuming</Title><Count>5</Count><SearchInput value={q} onChange={setQ} placeholder="Search table" width={320} /></Toolbar>
          <DataTable label="Top 5 time consuming external calls" columns={columns} rows={rows.filter(r => `${r.name} ${r.method ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()))} rowKey={r => r.name} minWidth={900} empty="No external calls match your search" />
        </Card>
      </Panel>
      <div className="row"><Button variant="link">Edit policies</Button></div>
    </>
  )
}
/** In the Make file this section never opens, so there is no design to rebuild. */
export const Databases = () => <p className="empty">Not designed yet: this section does not open in the Figma Make file.</p>
