import { useState } from 'react'
import { ChevronDown, ChevronRight, RotateCcw, Search, Server, Split } from 'lucide-react'
import { TimeChart, type Series } from '../components/charts'
import { Button, IconButton, SearchInput, Title } from '../components/controls'
import { DataTable, Pagination, ProgressBar, type Column } from '../components/data'
import { Card, Grid, Panel, Toolbar } from '../components/layout'
import { Count, QueryChip, Tag } from '../components/tags'
import { DEPLOY, TIME, shift, ticks } from '../data/shared'

const wave = [26, 27.5, 27, 26.5, 24, 23, 22, 22.4, 22.8, 22.8, 23.4, 23.6, 22.6]
const cpu: Series[] = ['magenta-700', 'purple-600', 'blue-500', 'cyan-500', 'green-500'].map((c, i) => ({ name: `Pod ${i + 1}`, color: `var(--c-${c})`, values: shift(wave, i * -2.2, 1 - i * .04) }))
const memory = cpu.map(s => ({ ...s, values: shift(s.values, 0, .18) }))
const groups = ['Cluster', 'Namespace', 'Workload']

type Row = { id: string; depth: number; group?: string; name?: string; status?: 'Failed' | 'Pending'; age: string }
const rows: Row[] = [
  { id: 'a', depth: 0, group: 'cx342', age: '7d' }, { id: 'b', depth: 1, group: 'Apigateway', age: '4d 4h' }, { id: 'c', depth: 2, group: '{Deployment}', age: '5w 2d' },
  { id: 'd', depth: 3, name: 'spot-p2-arm-01.mumbaisaas.a…', status: 'Failed', age: '4d 4h' }, { id: 'e', depth: 3, name: 'spot-p2-arm-01.mumbaisaas.a…', status: 'Pending', age: '4d 4h' },
]
const NODE = 'ip-172-31-26-227.us-east-2.compute.internal'

export function Infrastructure() {
  const [draft, setDraft] = useState(''), [q, setQ] = useState('')
  const [closed, setClosed] = useState(9), [by, setBy] = useState(groups)
  const match = q.trim().toLowerCase()
  const shown = rows.filter(r => r.depth <= closed && (!match || `${r.group ?? ''} ${r.name ?? ''} ${NODE}`.toLowerCase().includes(match)))
  const columns: Column<Row>[] = [
    { key: 'group', header: 'Group', width: 210, render: r => r.group && (
      <button type="button" className="tree" style={{ paddingLeft: r.depth * 18 }} aria-expanded={closed > r.depth} onClick={() => setClosed(closed > r.depth ? r.depth : 9)}>
        {closed > r.depth ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}<strong>{r.group}</strong><Count>12</Count>
      </button>) },
    { key: 'name', header: 'Name', width: 220, render: r => r.name && <strong>{r.name}</strong> },
    { key: 'status', header: 'Status', width: 130, render: r => r.status ? <Tag tone={r.status === 'Failed' ? 'red' : 'orange'}>{r.status}</Tag> : <div className="row"><Tag tone="green">2</Tag><Tag tone="orange">1</Tag><Tag tone="red">1</Tag></div> },
    { key: 'node', header: 'Node', width: 290, render: () => <Tag tone="blue">{NODE}</Tag> },
    { key: 'age', header: 'Age', width: 70, render: r => r.age },
  ]
  return (
    <>
      <form className="row" onSubmit={e => { e.preventDefault(); setQ(draft) }}>
        <SearchInput value={draft} onChange={v => { setDraft(v); if (!v) setQ('') }} placeholder="Search pods, nodes, workloads…" width="100%" />
        <Button type="submit" variant="primary" icon={Search}>Search</Button>
      </form>
      <Panel>
        <Grid min={240}>
          <Card header={<Title icon={Server}>Running pods</Title>}>
            <div className="big-number"><p>57.14<small>%</small></p><div className="row"><Count>12</Count> / 21 pods <ProgressBar value={57.14} label="Running pods" /></div></div>
          </Card>
          <Card header={<Title info>Top 5 CPU utilization</Title>}><TimeChart label="Top 5 CPU utilization" series={cpu} xTicks={TIME.filter((_, i) => i % 3 === 0)} yTicks={ticks({ '0 mcores': 0, '25 mcores': 25, '50 mcores': 50 })} yMax={50} deployAt={DEPLOY} format={v => `${v.toFixed(1)} mcores`} /></Card>
          <Card header={<Title info>Top 5 memory utilization</Title>}><TimeChart label="Top 5 memory utilization" series={memory} xTicks={TIME.filter((_, i) => i % 3 === 0)} yTicks={ticks({ '0 tib': 0, '6.82 tib': 6.82, '9.09 tib': 9.09 })} yMax={9.09} deployAt={DEPLOY} format={v => `${v.toFixed(2)} tib`} /></Card>
        </Grid>
      </Panel>
      <Card flush>
        <Toolbar>
          <Title>Pods</Title><Count>21</Count>
          <div className="query-row"><Title icon={Split}>Grouped by</Title>{by.map(g => <QueryChip key={g} draggable parts={[{ text: g, kind: 'label' }]} onRemove={() => setBy(b => b.filter(x => x !== g))} />)}<IconButton icon={RotateCcw} label="Reset grouping" size={14} onClick={() => setBy(groups)} /></div>
        </Toolbar>
        <DataTable label="Pods" columns={columns} rows={shown} rowKey={r => r.id} minWidth={920} empty="No pods match your search" />
        <Pagination text="Showing 1–10 of 21 Pods" page={1} pages={1} onPage={() => {}} />
      </Card>
    </>
  )
}
