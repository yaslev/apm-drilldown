import { useState } from 'react'
import { Columns2, Cpu, Download, Filter, Flame, Plus, RotateCcw, Table2, Timer } from 'lucide-react'
import { TimeChart, type Series } from '../components/charts'
import { Button, IconButton, SearchInput, SegmentedControl, Select, Switch, Title } from '../components/controls'
import { DataTable, ProgressBar, type Column } from '../components/data'
import { FlameGraph, type Frame } from '../components/FlameGraph'
import { Card, Panel, Toolbar } from '../components/layout'
import { frames, functions } from '../data/profile'
import { shift, ticks } from '../data/shared'

const wave = [1.6, 1.7, 1.8, 1.9, 2.2, 2.2, 2.1, 2.1, 2.1, 2.3, 2.6, 2.7, 2.5, 2.4, 1.9]
const pods: Series[] = [['cart-service-6…', 'red-500', .2], ['frontend-74b…', 'orange-400', -.2], ['order-process…', 'yellow-400', -.7], ['payment-ga…', 'green-500', .45], ['user-authen…', 'blue-500', 0]].map(([name, c, by]) => ({ name: name as string, color: `var(--c-${c})`, values: shift(wave, by as number) }))
const times = Array.from({ length: 11 }, (_, i) => `${String(1 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)
const podColumns: Column<Series>[] = [{ key: 'pod', header: 'Pods', render: s => <span className="legend"><span><i style={{ background: s.color }} />{s.name}</span></span> }, ...['Sum', 'Min', 'Max', 'Avg'].map((h): Column<Series> => ({ key: h, header: h, align: 'right', render: () => '3.22mC' }))]
type Fn = (typeof functions)[number]
const fnColumns: Column<Fn>[] = [
  { key: 'fn', header: 'Function', width: '46%', render: f => <span className="truncate" title={f.name}>{f.name}</span> },
  { key: 'self', header: 'Self', align: 'right', render: f => <span className="row is-end"><code>{f.self}</code><ProgressBar label="Self" width={28} value={f.a} color="var(--c-cyan-400)" /></span> },
  { key: 'total', header: 'Total', align: 'right', render: f => <span className="row is-end"><code>{f.total}</code><ProgressBar label="Total" width={28} value={f.b} color="var(--c-cyan-400)" /></span> },
]
export function Profiling() {
  const [q, setQ] = useState(''), [focus, setFocus] = useState<Frame | null>(null), [compare, setCompare] = useState(false)
  const [unit, setUnit] = useState<'Cores' | 'Time'>('Cores'), [view, setView] = useState<'Split' | 'Flame' | 'Table'>('Split')
  return (
    <Panel>
      <Card header={<><Title>CPU usage</Title><div className="query-row"><Title icon={Filter}>Filtered by</Title><IconButton icon={Plus} label="Add filter" tone="accent" size={14} /></div></>} actions={<Switch label="Compare" checked={compare} onChange={setCompare} />}>{null}</Card>
      <Card header={<><Title info>CPU utilization</Title><Select label="CPU utilization by" value="By pod" options={['By pod']} /></>} actions={<SegmentedControl label="Unit" value={unit} onChange={setUnit} segments={[{ value: 'Cores', icon: Cpu }, { value: 'Time', icon: Timer }]} />}>
        <div className="chart-with-side is-wide">
          <TimeChart label="CPU utilization by pod" series={pods} xTicks={times.map((label, i) => ({ label, at: .04 + i * .092 })).filter((_, i) => i % 2 === 0)} yTicks={ticks({ '1mC': 1, '2mC': 2, '3mC': 3, '4mC': 4, '5mC': 5 })} yMin={.5} yMax={5} format={v => `${v.toFixed(2)}mC`} height={190} />
          <div><DataTable dense label="Pods" columns={podColumns} rows={pods} rowKey={s => s.name} /><p className="total-row"><strong>Total cores</strong> 3.22mC</p></div>
        </div>
      </Card>
      <Card flush>
        <Toolbar end={<SegmentedControl label="View" value={view} onChange={setView} segments={[{ value: 'Split', icon: Columns2 }, { value: 'Flame', icon: Flame }, { value: 'Table', icon: Table2 }]} />}><Title info>Avg CPU Time per minute: 13 s</Title></Toolbar>
        <Toolbar end={<><Button variant="link" icon={RotateCcw} disabled={!focus && !q} onClick={() => { setFocus(null); setQ('') }}>Reset view</Button><Button variant="link" icon={Download}>Download</Button></>}><SearchInput value={q} onChange={setQ} placeholder="Search" width={240} /><span>Color by</span><Select label="Color by" value="Self CPU time" options={['Self CPU time']} /></Toolbar>
        <div className={`profile${view === 'Split' ? '' : ' is-single'}`}>
          {view !== 'Flame' && <DataTable label="Functions" columns={fnColumns} rows={functions.filter(f => f.name.toLowerCase().includes(q.trim().toLowerCase()))} rowKey={f => f.name} accent={f => f.color} empty="No functions match your search" />}
          {view !== 'Table' && <FlameGraph frames={frames} query={q} focus={focus} onFocus={setFocus} />}
        </div>
      </Card>
    </Panel>
  )
}
