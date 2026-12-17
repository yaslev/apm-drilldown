import { useState } from 'react'
import { Legend, TimeChart, useLegend, type Series } from '../components/charts'
import { SearchInput, Select, Title } from '../components/controls'
import { DataTable, MetricTile, type Column } from '../components/data'
import { DrawerHeader, useDrawer, type DrawerTab } from '../components/Drawer'
import { Card, Grid, Panel, Toolbar } from '../components/layout'
import { Count, MethodTag } from '../components/tags'
import { ticks } from '../data/shared'
import { windowAxis } from '../data/window'
import { logsTab } from './OccurrenceLogs'
import { countIn, findGroup, perOperation, spansIn, type ErrorGroup, type SpanRow } from '../data/errors'

type Focus = { from: number; to: number; label?: string }
/** Opened from a row of any errors table, as a new tab. Keeps the minute the breakdown was opened for. */
export const errorTypeTab = (name: string, focus?: Focus): DrawerTab => ({ id: `error-${name}`, title: findGroup(name).title, body: <ErrorType group={findGroup(name)} focus={focus} /> })

const fmt = (n: number) => n.toLocaleString('en-US')
const columns = (g: ErrorGroup): Column<SpanRow>[] => [
  { key: 'i', header: '#', width: 36, render: (_, i) => i + 1 },
  { key: 'time', header: 'Timestamp', width: 160, render: r => r.time },
  ...(g.operations.some(o => o.method) ? [{ key: 'method', header: 'Method', width: 70, render: (r: SpanRow) => r.method ? <MethodTag method={r.method} /> : '-' }] : []),
  { key: 'op', header: 'Operation', render: r => <strong className="truncate" title={r.operation}>{r.operation}</strong> },
  { key: 'app', header: 'Application', width: 100, render: r => r.application },
  { key: 'ms', header: 'Duration', align: 'right', width: 80, render: r => r.duration },
  { key: 'rpc', header: 'Rpc.Service', width: 95, render: () => '-' },
  { key: 'peer', header: 'Net.Peer.Name', width: 110, render: () => '-' },
  { key: 'msg', header: 'Message', render: r => r.message ? <span className="error-message">{r.message}</span> : '-' },
  { key: 'trace', header: 'Trace ID', width: 140, render: r => <code className="truncate" title={r.traceId}>{r.traceId}</code> },
]

function ErrorType({ group, focus }: { group: ErrorGroup; focus?: Focus }) {
  const [q, setQ] = useState(''), [method, setMethod] = useState('Select an option'), [operation, setOperation] = useState('Select an option'), [order, setOrder] = useState('Latest')
  const { openTab } = useDrawer()
  // Same window as the level above: count, chart and occurrences are only for those minutes.
  const axis = windowAxis(focus)
  const ops: Series[] = perOperation(group).map(o => ({ ...o, values: axis.cut(o.values) }))
  const legend = useLegend(ops)
  const top = Math.max(...ops[0].values.map((_, i) => ops.reduce((a, o) => a + o.values[i], 0)))
  const yTop = Math.max(Math.ceil(top / 100) * 100, 10)
  const rows = spansIn(group, focus)
    .filter(s => (operation === 'Select an option' || s.operation === operation) && `${s.operation} ${s.message}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => order === 'Latest' ? b.time.localeCompare(a.time) : a.time.localeCompare(b.time))
  return (
    <>
      <DrawerHeader title={group.title}
        end={<><span className="field-label">Method:</span><Select variant="field" label="Method" value={method} options={['Select an option', 'GET', 'POST']} onChange={setMethod} /><span className="field-label">Operation:</span><Select variant="field" label="Operation" value={operation} options={['Select an option', ...group.operations.map(o => o.name)]} onChange={setOperation} /></>} />
      <div className="drawer-body">
        <Panel>
          <Title>Overview</Title>
          <Grid min={180}><MetricTile name="Count" value={fmt(countIn(group, focus))} /><MetricTile name="P95 latency" value={group.p95} /><MetricTile name="First seen" value={group.first} /><MetricTile name="Last seen" value={focus && spansIn(group, focus)[0] ? spansIn(group, focus)[0].time.slice(0, 16) : group.last} /></Grid>
        </Panel>
        <Panel>
          <Card header={<><Title>Error by Operations</Title><Select label="Errors shown as" value="Count" options={['Count']} /><Select label="Operations included" value="All" options={['All']} /><span>of {group.operations.length}</span></>}>
            <div className="chart-with-side">
              <TimeChart label="Errors per minute by operation" type="bar" series={legend.visible} xTicks={axis.xTicks} yTicks={ticks({ '0': 0, [fmt(yTop / 2)]: yTop / 2, [fmt(yTop)]: yTop })} yMax={yTop} deployAt={axis.deployAt} health={axis.health} format={v => fmt(v)} sync={focus ? 'window' : undefined} />
              <Legend title="Operations" vertical items={ops.map(o => ({ ...o, label: `${o.name} · max ${fmt(Math.max(...o.values))}` }))} {...legend} />
            </div>
          </Card>
        </Panel>
        <Card flush fill>
          <Toolbar end={<Select variant="field" label="Filter by" value={order} options={['Latest', 'Oldest']} onChange={setOrder} />}><Title>Errors</Title><Count>{fmt(countIn(group, focus))}</Count><SearchInput value={q} onChange={setQ} placeholder="Search" width={300} /></Toolbar>
          <DataTable label="Error spans" columns={columns(group)} rows={rows} rowKey={(r, i) => `${r.time}-${i}`} fit minWidth={860} empty="No errors match your search"
            onRowClick={r => openTab(logsTab(r, focus))} rowLabel={r => `Open logs for ${r.operation} at ${r.time}`} />
        </Card>
      </div>
    </>
  )
}
