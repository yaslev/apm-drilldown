import { useState } from 'react'
import { Database, Hash, Maximize, MoreVertical, Percent, TrendingUp } from 'lucide-react'
import { Legend, TimeChart, useLegend, type Series } from '../components/charts'
import { Button, IconButton, SearchInput, SegmentedControl, Select, Title } from '../components/controls'
import { DataTable, type Column } from '../components/data'
import { DrawerHeader, type DrawerTab } from '../components/Drawer'
import { Card, Grid, Panel, Toolbar } from '../components/layout'
import { ServiceIcon } from '../components/ServiceIcon'
import { Count } from '../components/tags'
import { DEPLOY, ROLLBACK, HEALTH_STRIP, TIME, align, curve, shift, ticks } from '../data/shared'
import { ExternalCalls, calls, consuming } from '../sections/ExternalCalls'

/** Opened from the cassandra and cartService rows in Dependencies, as in the Make file. */
export const dependencyTab = (name: string): DrawerTab => name === 'cartService'
  ? { id: `dep-${name}`, title: name, body: <><DrawerHeader icon={<ServiceIcon runtime="python" />} title={`${name} : external call`} /><div className="drawer-body"><ExternalCalls /></div></> }
  : { id: `dep-${name}`, title: name, body: <DatabaseDrawer name={name} /> }

const y5 = ticks({ y1: 1, y2: 2, y3: 3, y4: 4, y5: 5 })
const ops: Series[] = ['cyan-800', 'cyan-700', 'cyan-500', 'cyan-400'].map((c, i) => ({ name: `Operation ${i + 1}`, color: `var(--c-${c})`, values: shift(align([3.6, 3.8, 3.9, 4, 4.2, 4.3, 4.3, 4.4, 4.5, 4.6, 4.6, 4.4], 1.55, { cap: 7.2 }), -i * .4) }))
// Failures stay near zero and pile up in the warning and critical minutes.
const failures: Series[] = calls.map((s, i) => ({ ...s, color: `var(--c-${['red-800', 'pink-600', 'red-500', 'pink-400', 'magenta-300'][i]})`, values: curve({ base: .02, peak: .9, n: s.values.length, bar: true, seed: i + 2 }) }))

type Row = { op: string; system: 'dynamodb' | 'postgresql'; db: string; table: string; p95: number; delta: string; up?: boolean; ms: number; share: string }
// The first three rows are the Make file's; the rest repeat its pattern.
const rows: Row[] = [
  { op: 'Update', system: 'dynamodb', db: 'billing_db', table: '["billing_transactions"]', p95: 536, delta: '+19%', up: true, ms: 9400, share: '94%' },
  { op: 'Insert', system: 'postgresql', db: 'dynamod.eu-north-1', table: '["customers_data"]', p95: 429, delta: '13%', ms: 4700, share: '47%' },
  { op: 'Select', system: 'dynamodb', db: 'orders-dynamodb', table: '["order_events"]', p95: 583, delta: '13%', ms: 1800, share: '18%' },
  { op: 'Select', system: 'postgresql', db: 'orders_db', table: '["orders"]', p95: 312, delta: '8%', ms: 1200, share: '12%' },
  { op: 'Delete', system: 'dynamodb', db: 'sessions', table: '["sessions"]', p95: 204, delta: '4%', ms: 600, share: '6%' },
]
const delta = (r: Row) => <span className={r.up ? 'delta-up' : 'delta'}>{r.delta}</span>
const columns: Column<Row>[] = [
  { key: 'n', header: '#', width: 40, render: (_, i) => <span className="delta">{i + 1}</span> },
  { key: 'op', header: 'DB operation', width: 110, render: r => <strong>{r.op}</strong> },
  { key: 'sys', header: 'DB system', width: 120, render: r => <span className="title is-regular">{r.system === 'postgresql' ? <ServiceIcon runtime="postgres" /> : <Database size={14} aria-hidden />}{r.system}</span> },
  { key: 'db', header: 'DB name', width: 140, render: r => <span className="truncate" title={r.db}>{r.db}</span> },
  { key: 'table', header: 'Table', width: 160, render: r => <span className="truncate" title={r.table}>{r.table}</span> },
  { key: 'p95', header: 'P95', align: 'right', width: 100, render: r => <><strong>{r.p95}</strong>{delta(r)}</> },
  { key: 'q', header: 'Total queries', align: 'right', width: 120, render: r => <><strong>{r.p95}</strong>{delta(r)}</> },
  { key: 'f', header: 'Failures rate', align: 'right', width: 110, render: r => <><strong>{r.p95}</strong>{delta(r)}</> },
  { key: 't', header: <Title info>Total time spent</Title>, align: 'right', width: 140, render: r => <><strong>{r.ms} ms</strong><span className="delta">{r.share}</span></> },
]

function DatabaseDrawer({ name }: { name: string }) {
  const [q, setQ] = useState(''), [unit, setUnit] = useState<'%' | '#'>('%')
  const c = useLegend(consuming), o = useLegend(ops), x = useLegend(calls), f = useLegend(failures)
  const share = (v: number, i: number) => `${Math.round((v / c.visible.reduce((sum, s) => sum + s.values[i], 0)) * 100)}%`
  return (
    <>
      <DrawerHeader icon={<Database size={16} aria-hidden />} title={name} />
      <div className="drawer-body">
        <Panel>
          <Grid min={320} pairs>
            <Card header={<Title info>Time consuming</Title>} actions={<><Select label="Series shown" value="All" options={['All']} /><strong>of 10</strong><SegmentedControl label="Values shown as" value={unit} onChange={setUnit} segments={[{ value: '%', icon: Percent }, { value: '#', icon: Hash }]} iconOnly /><IconButton icon={Maximize} label="Expand" size={14} /><IconButton icon={MoreVertical} label="Time consuming actions" size={14} /></>}>
              <div className="chart-with-side is-narrow">
                <TimeChart label="Time consuming by database" type="area" stacked series={c.visible} xTicks={TIME} health={HEALTH_STRIP} yTicks={[...y5, { at: 6, label: 'y6' }]} yMax={6} deployAt={DEPLOY} rollbackAt={ROLLBACK} format={(v, i) => unit === '%' ? share(v, i) : v.toFixed(1)} sync="db" />
                <Legend vertical title="Databases" items={consuming} {...c} />
              </div>
            </Card>
            <Card header={<><Title>Query time</Title><Select label="Query time by" value="Service" options={['Service']} /></>}>
              <TimeChart label="Query time by operation" series={o.visible} xTicks={TIME} yTicks={ticks({ '5ms': 5, '7.5ms': 7.5 })} yMin={2} yMax={7.5} deployAt={DEPLOY} rollbackAt={ROLLBACK} health={HEALTH_STRIP} format={v => `${v.toFixed(1)}ms`} sync="db" />
              <Legend items={ops} {...o} onAll={undefined} />
            </Card>
            <Card header={<><Title>Queries</Title><Select label="Queries shown" value="Top 5 (of 35)" options={['Top 5 (of 35)']} /></>}>
              <TimeChart label="Queries over time" type="bar" series={x.visible} xTicks={TIME} yTicks={y5} yMax={5} deployAt={DEPLOY} rollbackAt={ROLLBACK} health={HEALTH_STRIP} sync="db" />
              <Legend items={[...calls].reverse()} {...x} onAll={undefined} />
            </Card>
            <Card header={<><Title>Number of failures</Title><Select label="Failures shown" value="Top 5 (of 35)" options={['Top 5 (of 35)']} /></>}>
              <TimeChart label="Failures over time" type="bar" series={f.visible} xTicks={TIME} yTicks={y5} yMax={5} deployAt={DEPLOY} rollbackAt={ROLLBACK} health={HEALTH_STRIP} sync="db" />
              <Legend items={[...failures].reverse()} {...f} onAll={undefined} />
            </Card>
          </Grid>
        </Panel>
        <Card flush>
          <Toolbar end={<Button variant="link" icon={TrendingUp}>Compared to 1 day ago</Button>}><Title>Databases</Title><Count>17</Count><SearchInput value={q} onChange={setQ} placeholder="Search table" width={280} /></Toolbar>
          <DataTable label="Databases" columns={columns} rows={rows.filter(r => Object.values(r).join(' ').toLowerCase().includes(q.trim().toLowerCase()))} rowKey={(_, i) => i} minWidth={1040} empty="No database operations match your search" />
        </Card>
      </div>
    </>
  )
}

