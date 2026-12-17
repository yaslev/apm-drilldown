import { useState } from 'react'
import { ArrowRight, ChevronDown, ChevronRight, CircleX, Code, Merge, PanelLeftClose, PanelLeftOpen, Plus, SendHorizontal, Split } from 'lucide-react'
import { TimeChart } from '../components/charts'
import { Button, IconButton, SearchInput, Title } from '../components/controls'
import { DataTable, type Column } from '../components/data'
import { Card, Toolbar } from '../components/layout'
import { Count, QueryChip } from '../components/tags'
import { ticks } from '../data/shared'

const FIELD = 'cx_rum.session_context.ip_geoip.country'
const values: [string, string?][] = [['Value', 'OUT'], ['Quantity', 'IN'], ['Total'], ['Discount'], ['Final price']]
const pinned = ['3/15', '2/9', '1/15']
function Field({ count, defaultOpen = false }: { count?: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen), [q, setQ] = useState('')
  return (
    <div className="field">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}<strong title={FIELD}>{FIELD}</strong>{count && <Count>{count}</Count>}</button>
      {open && <div className="field-body"><SearchInput value={q} onChange={setQ} placeholder="Search values" width="100%" />{values.filter(v => v[0].toLowerCase().includes(q.trim().toLowerCase())).map(([v, dir]) => <div key={v}><span>{v}</span><small>{dir}</small></div>)}<Button variant="link">Show more (4)</Button></div>}
    </div>
  )
}
const columns: Column<number>[] = [
  { key: '#', header: '#', width: 40, render: r => r }, { key: 't', header: 'Timestamp', width: 190, render: () => '20/03/2023 16:32:52.289 pm' },
  { key: 'raw', header: 'Raw log', render: () => <code>kubernetes.container.id dd6e99…</code> },
]
const agg = [{ text: '{{Aggregation}}', kind: 'function' as const }, { text: '{{Key}}', kind: 'field' as const }]
const cond = [{ text: 'Key', kind: 'key' as const }, { text: '=', kind: 'op' as const }, { text: 'Value,Value,Value +5', kind: 'value' as const }]
const nothing = () => {}
export function Logs() {
  const [q, setQ] = useState(''), [fields, setFields] = useState(true)
  const show = FIELD.includes(q.trim().toLowerCase())
  return (
    <>
      <Card>
        <div className="query-builder">
          <div className="row"><div className="query-row grow"><QueryChip parts={cond} onRemove={nothing} /><span className="query-chip">OR</span><QueryChip parts={cond} onRemove={nothing} /><span className="query-chip">AND</span><QueryChip parts={[{ text: '“Free text”', kind: 'field' }]} onRemove={nothing} /><span className="grow" /><IconButton icon={CircleX} label="Clear query" /><IconButton icon={Code} label="Edit as code" /></div><Button variant="primary" icon={SendHorizontal}>Run</Button></div>
          <div className="wrap">
            <div className="query-row"><Merge size={14} aria-hidden /><QueryChip parts={agg} onRemove={nothing} /><QueryChip parts={agg} onRemove={nothing} /><IconButton icon={Plus} label="Add aggregation" /><IconButton icon={CircleX} label="Clear aggregations" /></div>
            <div className="query-row"><Split size={14} aria-hidden /><QueryChip parts={[{ text: 'Label', kind: 'label' }]} onRemove={nothing} /><ArrowRight size={14} aria-hidden /><QueryChip parts={[{ text: 'Label', kind: 'label' }]} onRemove={nothing} /><IconButton icon={Plus} label="Add label" /><IconButton icon={CircleX} label="Clear labels" /></div>
          </div>
          <div className="row"><Button variant="link" icon={Plus}>Sorting</Button><Button variant="link" icon={Plus}>Limit</Button><Button variant="link" icon={Plus}>Having</Button></div>
        </div>
      </Card>
      <div className={`logs${fields ? '' : ' is-single'}`}>
        {fields && <Card flush>
          <Toolbar end={<IconButton icon={PanelLeftClose} label="Hide fields" tone="accent" onClick={() => setFields(false)} />}><Title>Fields (103)</Title></Toolbar>
          <div className="fields" tabIndex={0} role="region" aria-label="Fields">
            <SearchInput value={q} onChange={setQ} placeholder="Search value" width="100%" />
            <small>Pinned fields (3)</small>{show && pinned.map((c, i) => <Field key={c} count={c} defaultOpen={i === 1} />)}
            <small>All fields</small>{show && Array.from({ length: 14 }, (_, i) => <Field key={i} />)}
            {!show && <p className="empty">No fields match your search</p>}
          </div>
        </Card>}
        <div className="stack">
          <Card header={<Title info>All logs over time by severity</Title>} actions={!fields && <Button icon={PanelLeftOpen} onClick={() => setFields(true)}>Show fields</Button>}>
            <TimeChart label="Logs over time by severity" type="area" series={[{ name: 'Warning', color: 'var(--status-warning)', values: [4.2, 2.6, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2] }]} xTicks={[]} yTicks={ticks({ y3: 3, y4: 4, y5: 5, y6: 6 })} yMin={2} yMax={6} deployAt={.68} height={150} />
          </Card>
          <Card flush><Toolbar><Title>23.4K logs found</Title></Toolbar><DataTable dense label="Logs" columns={columns} rows={[1, 2, 3, 4, 5, 6, 7, 8, 9]} rowKey={r => r} minWidth={460} /><div className="card-footer">Show columns: 7 of 30</div></Card>
        </div>
      </div>
    </>
  )
}
