import { useState } from 'react'
import { BarChart3 } from 'lucide-react'
import { Legend, TimeChart, useLegend, type Series } from '../components/charts'
import { Button, SearchInput, Select, Title } from '../components/controls'
import { DataTable, MetricTile, type Column } from '../components/data'
import { useDrawer } from '../components/Drawer'
import { Card, Grid, Panel, Toolbar } from '../components/layout'
import { errorTypeTab } from '../drawers/ErrorType'
import { Count, Tag } from '../components/tags'
import { DEPLOY, HEALTH_STRIP, TIME, ticks } from '../data/shared'
import { errorRate, totalErrors } from '../data/service'
import { countOf, errorGroups, perMinute, type ErrorGroup, type Operation } from '../data/errors'

const fmt = (n: number) => n.toLocaleString('en-US')
const series: Series[] = errorGroups.map((g, i) => ({ name: g.name, color: i ? 'var(--c-orange-400)' : 'var(--c-red-500)', values: perMinute(g) }))
const max = (s: Series) => Math.max(...s.values)
const yTop = Math.ceil(Math.max(...series[0].values.map((v, i) => v + series[1].values[i])) / 500) * 500
const requests = Math.round(totalErrors / (+errorRate / 100))

/** An operation chip as in Coralogix: name and how many errors it had. */
export const OperationChip = ({ op, count }: { op: Operation; count: number }) => (
  <span className="op-chip" title={`${op.name} (${fmt(count)})`}>{op.method && <Tag tone="green">GET</Tag>}<code>{op.method ? op.name.replace(/^GET /, '') : op.name}</code><span>({fmt(count)})</span></span>
)
const opCounts = (g: ErrorGroup) => {
  const all = g.operations.reduce((a, o) => a + o.weight, 0), n = countOf(g)
  return g.operations.map(o => ({ op: o, count: Math.round(n * o.weight / all) }))
}
const columns: Column<ErrorGroup>[] = [
  { key: 'i', header: '#', width: 36, render: (_, i) => i + 1 },
  { key: 'msg', header: 'Error message', width: 190, render: g => <span className="error-message nowrap">{g.name}</span> },
  { key: 'ops', header: 'Operations', render: g => { const ops = opCounts(g), shown = ops.some(o => o.op.method) ? 2 : 3; return <div className="op-list">{ops.slice(0, shown).map(o => <OperationChip key={o.op.name} {...o} />)}{ops.length > shown && <Tag tone="blue">+{ops.length - shown}</Tag>}</div> } },
  { key: 'first', header: 'First appearance', width: 130, render: g => g.first },
  { key: 'last', header: 'Last appearance', width: 130, render: g => g.last },
  { key: 'n', header: 'Occurrences', align: 'right', width: 100, render: g => <strong>{fmt(countOf(g))}</strong> },
  { key: 'rate', header: <Title info>Errors %</Title>, align: 'right', width: 90, render: g => `${(countOf(g) / requests * 100).toFixed(1)}%` },
]

type Props = { /** Shades the minute the drawer was opened for. */ focus?: { from: number; to: number; label?: string }; /** In a drawer: the table runs to the bottom. */ fill?: boolean }
export function Errors({ focus, fill }: Props) {
  const [q, setQ] = useState('')
  const legend = useLegend(series)
  const { openTab } = useDrawer()
  return (
    <>
      <Panel><Title>Overview</Title><Grid min={200}><MetricTile name="Error groups" value={errorGroups.length} /><MetricTile name="Total errors" value={fmt(totalErrors)} /><MetricTile name="Errors rate" value={`${errorRate}%`} /></Grid></Panel>
      <Panel>
        <Card header={<><Title>Error</Title><Select label="Errors shown as" value="Count" options={['Count']} /><Select label="Errors included" value="All" options={['All']} /><span>of {errorGroups.length}</span></>} actions={<Button variant="ghost" icon={BarChart3}>Metric</Button>}>
          <div className="chart-with-side">
            <TimeChart label="Errors per minute by error group" type="bar" series={legend.visible} xTicks={TIME} yTicks={ticks({ '0': 0, [fmt(yTop / 2)]: yTop / 2, [fmt(yTop)]: yTop })} yMax={yTop} deployAt={DEPLOY} health={HEALTH_STRIP} format={v => fmt(v)} height={210} highlight={focus} />
            <Legend title="Error groups" vertical items={series.map(s => ({ ...s, label: `${s.name} · max ${fmt(max(s))}` }))} {...legend} />
          </div>
        </Card>
      </Panel>
      <Card flush fill={fill}>
        <Toolbar><Title>Error groups</Title><Count>{errorGroups.length}</Count><SearchInput value={q} onChange={setQ} placeholder="Search errors by status code" width={340} /></Toolbar>
        <DataTable label="Error groups" columns={columns} rows={errorGroups.filter(g => g.name.toLowerCase().includes(q.trim().toLowerCase()))} rowKey={g => g.name} maxHeight={fill ? undefined : 330} fit minWidth={760} empty="No errors match your search"
          onRowClick={g => openTab(errorTypeTab(g.name, focus))} rowLabel={g => `Open error group ${g.name}`} />
      </Card>
    </>
  )
}
