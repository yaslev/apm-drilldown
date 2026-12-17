import { useState } from 'react'
import { BarChart3 } from 'lucide-react'
import { Legend, TimeChart, useLegend, type Series } from '../components/charts'
import { Button, SearchInput, Select, Title } from '../components/controls'
import { DataTable, MetricTile, type Column } from '../components/data'
import { useDrawer } from '../components/Drawer'
import { Card, Grid, Panel, Toolbar } from '../components/layout'
import { errorTypeTab } from '../drawers/ErrorType'
import { Count, Tag } from '../components/tags'
import { stamp, ticks } from '../data/shared'
import { windowAxis } from '../data/window'
import { countIn, errorGroups, errorsIn, perMinute, rateIn, requestsIn, type ErrorGroup, type Operation, type Window } from '../data/errors'

const fmt = (n: number) => n.toLocaleString('en-US')
const series: Series[] = errorGroups.map((g, i) => ({ name: g.name, color: i ? 'var(--error-2)' : 'var(--error-1)', values: perMinute(g) }))
const max = (s: Series) => Math.max(...s.values)

/** An operation chip as in Coralogix: name and how many errors it had. */
export const OperationChip = ({ op, count }: { op: Operation; count: number }) => (
  <span className="op-chip" title={`${op.name} (${fmt(count)})`}>{op.method && <Tag tone="green">GET</Tag>}<code>{op.method ? op.name.replace(/^GET /, '') : op.name}</code><span>({fmt(count)})</span></span>
)
const opCounts = (g: ErrorGroup, w?: Window) => {
  const all = g.operations.reduce((a, o) => a + o.weight, 0), n = countIn(g, w)
  return g.operations.map(o => ({ op: o, count: Math.round(n * o.weight / all) }))
}
/** With a window, every count, rate and "last appearance" is for that window only. */
const columns = (w?: Window): Column<ErrorGroup>[] => [
  { key: 'i', header: '#', width: 36, render: (_, i) => i + 1 },
  { key: 'msg', header: 'Error message', width: 190, render: g => <span className="error-message nowrap">{g.name}</span> },
  { key: 'ops', header: 'Operations', render: g => { const ops = opCounts(g, w), shown = ops.some(o => o.op.method) ? 2 : 3; return <div className="op-list">{ops.slice(0, shown).map(o => <OperationChip key={o.op.name} {...o} />)}{ops.length > shown && <Tag tone="blue">+{ops.length - shown}</Tag>}</div> } },
  { key: 'first', header: 'First appearance', width: 160, render: g => <span className="nowrap">{stamp(g.first)}</span> },
  { key: 'last', header: 'Last appearance', width: 160, render: g => <span className="nowrap">{stamp(g.last)}</span> },
  { key: 'n', header: 'Occurrences', align: 'right', width: 100, render: g => <strong>{fmt(countIn(g, w))}</strong> },
  { key: 'rate', header: <Title info>Errors %</Title>, align: 'right', width: 90, render: g => `${(countIn(g, w) / requestsIn(w) * 100).toFixed(1)}%` },
]

type Props = { /** Shades the minute the drawer was opened for. */ focus?: { from: number; to: number; label?: string }; /** In a drawer: the table runs to the bottom. */ fill?: boolean }
export function Errors({ focus, fill }: Props) {
  const [q, setQ] = useState('')
  // In a drawer for a time window, the chart shows only that window's minutes.
  const axis = windowAxis(focus)
  const shown = series.map(s => ({ ...s, values: axis.cut(s.values) }))
  const top = Math.max(...shown[0].values.map((v, i) => v + shown[1].values[i]))
  const yTop = Math.max(Math.ceil(top / 500) * 500, 500)
  const legend = useLegend(shown)
  const { openTab } = useDrawer()
  // In a drawer opened for a time window, only the groups that had errors in it.
  const groups = errorGroups.filter(g => countIn(g, focus) > 0)
  return (
    <>
      <Panel><Title>Overview</Title><Grid min={200}><MetricTile name="Error groups" value={groups.length} /><MetricTile name="Total errors" value={fmt(errorsIn(focus))} /><MetricTile name="Errors rate" value={`${rateIn(focus)}%`} /></Grid></Panel>
      <Panel>
        <Card header={<><Title>Error</Title><Select label="Errors shown as" value="Count" options={['Count']} /><Select label="Errors included" value="All" options={['All']} /><span>of {errorGroups.length}</span></>} actions={<Button variant="ghost" icon={BarChart3}>Metric</Button>}>
          <div className="chart-with-side">
            <TimeChart label="Errors per minute by error group" type="bar" series={legend.visible} toPage={axis.toPage} xTicks={axis.xTicks} yTicks={ticks({ '0': 0, [fmt(yTop / 2)]: yTop / 2, [fmt(yTop)]: yTop })} yMax={yTop} deployAt={axis.deployAt} rollbackAt={axis.rollbackAt} health={axis.health} format={v => fmt(v)} sync={focus ? 'window' : undefined} />
            <Legend title="Error groups" vertical items={shown.map(s => ({ ...s, label: `${s.name} · max ${fmt(max(s))}` }))} {...legend} />
          </div>
        </Card>
      </Panel>
      <Card flush fill={fill}>
        <Toolbar><Title>Error groups</Title><Count>{groups.length}</Count><SearchInput value={q} onChange={setQ} placeholder="Search errors by status code" width={340} /></Toolbar>
        <DataTable label="Error groups" columns={columns(focus)} rows={groups.filter(g => g.name.toLowerCase().includes(q.trim().toLowerCase()))} rowKey={g => g.name} maxHeight={fill ? undefined : 330} fit minWidth={760} empty="No errors match your search"
          onRowClick={g => openTab(errorTypeTab(g.name, focus))} rowLabel={g => `Open error group ${g.name}`} />
      </Card>
    </>
  )
}
