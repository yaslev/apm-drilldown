import { useState } from 'react'
import { Legend, TimeChart, useLegend, type Series } from '../components/charts'
import { SearchInput, Select, Title } from '../components/controls'
import { DataTable, MetricTile, type Column } from '../components/data'
import { DrawerHeader, type DrawerTab } from '../components/Drawer'
import { Card, Grid, Panel, Toolbar } from '../components/layout'
import { Count, MethodTag } from '../components/tags'
import { DEPLOY, HEALTH_STRIP, TIME, ticks } from '../data/shared'

/** Opened from a row of any errors table, as a new tab. */
export const errorTypeTab = (type: string): DrawerTab => ({ id: `error-${type}`, title: `Error type: ${type}`, body: <ErrorType type={type} /> })

const byTx: Series[] = [
  { name: '/product/5', color: 'var(--c-red-800)', values: [30, 24, 22, 28, 24, 22, 32, 34, 84, 50, 48, 52, 40, 38, 46, 47, 44, 40, 42, 22] },
  { name: '/cart/checkout', color: 'var(--c-red-400)', values: [66, 62, 60, 58, 56, 50, 45, 45, 48, 49, 50, 50, 47, 44, 38, 36, 40, 42, 44, 54] },
  { name: '/cart', color: 'var(--c-red-300)', values: [46, 48, 50, 50, 48, 44, 38, 38, 42, 42, 44, 45, 42, 38, 30, 28, 32, 34, 36, 50] },
  { name: '/purchase', color: 'var(--c-red-500)', values: [20, 38, 44, 46, 44, 40, 28, 30, 30, 12, 8, 10, 8, 14, 22, 20, 18, 22, 24, 42] },
  { name: '/product3', color: 'var(--c-orange-400)', values: [16, 40, 46, 48, 46, 42, 30, 32, 32, 14, 10, 12, 10, 16, 24, 22, 20, 24, 26, 44] },
  { name: '/product2', color: 'var(--c-yellow-400)', values: [14, 36, 42, 44, 42, 38, 26, 28, 28, 10, 6, 8, 6, 12, 20, 18, 16, 20, 22, 40] },
]
type Span = { message: string; method: 'Post' | 'Get'; tx: string; ms: string; version: string }
// The first three rows are the Make file's; the rest repeat its pattern.
const spans: Span[] = [
  { message: 'Fiber failed. A checked error was not handled.', method: 'Post', tx: '/product/5', ms: '2.59 ms', version: '2.1.1' },
  { message: 'Fiber failed. A checked error was not handled.', method: 'Post', tx: '/cart/checkout', ms: '2.59 ms', version: '2.1.2' },
  { message: 'HTTP request failed. A checked error was not handled.', method: 'Post', tx: '/cart/checkout', ms: '2.59 ms', version: '2.1.3' },
  { message: 'HTTP request failed. A checked error was not handled.', method: 'Get', tx: '/cart', ms: '2.41 ms', version: '2.1.3' },
  { message: 'Fiber failed. A checked error was not handled.', method: 'Get', tx: '/purchase', ms: '2.38 ms', version: '2.1.4' },
]
const columns: Column<Span>[] = [
  { key: 'msg', header: 'Error message', width: 230, render: r => <span className="error-message">{r.message}</span> },
  { key: 'method', header: 'Method', width: 80, render: r => <MethodTag method={r.method} /> },
  { key: 'tx', header: 'Transactions', width: 140, render: r => <strong>{r.tx}</strong> },
  { key: 'app', header: 'Application', width: 100, render: () => 'Default' },
  { key: 'ms', header: 'Duration', align: 'right', width: 90, render: r => r.ms },
  { key: 'rpc', header: 'Rpc.Service', width: 130, render: () => <span className="truncate" title="com.coralogix.catalog">com.coralogix.catalog</span> },
  { key: 'peer', header: 'Net.Peer.Name', width: 110, render: () => '-' },
  { key: 'ver', header: 'Version', width: 80, render: r => r.version },
]

function ErrorType({ type }: { type: string }) {
  const [q, setQ] = useState(''), [version, setVersion] = useState('Select version')
  const legend = useLegend(byTx)
  return (
    <>
      <DrawerHeader title={<>Error type: <span className="is-regular">{type}</span></>} end={<Select variant="field" label="Version" value={version} options={['Select version', '2.1.1', '2.1.2', '2.1.3', '2.1.4']} onChange={setVersion} />} />
      <div className="drawer-body">
        <Panel>
          <Title>Overview</Title>
          <Grid min={180}><MetricTile name="Count" value="432" /><MetricTile name="P95 latency" value="82,000" /><MetricTile name="First seen" value="30.11.2025 12:20" /><MetricTile name="Last seen" value="30.11.2025 12:34" /></Grid>
        </Panel>
        <Panel>
          <Card header={<><Title>Errors</Title><Select label="Errors shown as" value="Count" options={['Count']} /><Select label="Errors included" value="All" options={['All']} /><span>of 1</span></>}>
            <div className="chart-with-side">
              <TimeChart label="Errors by transaction" series={legend.visible} xTicks={TIME} yTicks={ticks({ '0%': 0, '25%': 25, '50%': 50, '75%': 75, '100%': 100 })} yMax={100} deployAt={DEPLOY} health={HEALTH_STRIP} format={v => `${v}%`} height={210} />
              <Legend title="Transactions" vertical items={byTx} {...legend} />
            </div>
          </Card>
        </Panel>
        <Card flush>
          <Toolbar><Title>Spans</Title><Count>345</Count><SearchInput value={q} onChange={setQ} placeholder="Search errors by status code" width={300} /></Toolbar>
          <DataTable label="Spans" columns={columns} rows={spans.filter(s => `${s.message} ${s.tx}`.toLowerCase().includes(q.trim().toLowerCase()))} rowKey={(_, i) => i} minWidth={960} empty="No spans match your search" />
        </Card>
      </div>
    </>
  )
}
