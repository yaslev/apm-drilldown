import { useState } from 'react'
import { ChevronDown, ChevronRight, Columns3, Database, Download, Plus, PanelLeftClose, PanelLeftOpen, Settings2, SendHorizontal, Sparkles, Code, Hammer, X } from 'lucide-react'
import { Legend, TimeChart, useLegend, type Series } from '../components/charts'
import { Button, IconButton, SearchInput, SegmentedControl, Select, Title } from '../components/controls'
import { DataTable, type Column } from '../components/data'
import { Card } from '../components/layout'
import { Count, Tag, type Tone } from '../components/tags'
import { DEPLOY, TIME, ticks, HEALTH_STRIP } from '../data/shared'
import './logs.css'

/* Follows the live Coralogix Explore > Logs screen: a query card (Builder / DataPrime / AI Prompt, dataset,
   Lucene query, Aggregate and Group by, Run), a Fields panel on the left, "Count all grouped by severity" bars,
   then Overview / Logs / Templates tabs over the log table (Timestamp, Severity, Content, Application, Subsystem).
   All data is made up and follows this page's incident: deploy 07:04:12, warning until 07:05, critical 07:05–07:07. */

type Severity = 'Info' | 'Warning' | 'Error' | 'Critical'
const sevColor: Record<Severity, string> = { Info: 'var(--c-cyan-500)', Warning: 'var(--status-warning)', Error: 'var(--status-critical)', Critical: 'var(--status-breached)' }
const sevTone: Record<Severity, Tone> = { Info: 'blue', Warning: 'yellow', Error: 'red', Critical: 'red' }

// Logs per minute, in thousands. One bar per minute, 07:00 to 07:15.
const perMinute: Record<Severity, number[]> = {
  Info: [1.52, 1.48, 1.55, 1.5, 1.61, 1.38, 1.32, 1.44, 1.58, 1.53, 1.49, 1.56, 1.51, 1.47, 1.54],
  Warning: [0.08, 0.1, 0.07, 0.09, 0.74, 0.52, 0.46, 0.21, 0.1, 0.09, 0.08, 0.1, 0.07, 0.09, 0.08],
  Error: [0.01, 0.02, 0.01, 0.01, 0.12, 1.94, 2.31, 0.18, 0.03, 0.02, 0.01, 0.02, 0.01, 0.01, 0.02],
  Critical: [0, 0, 0, 0, 0, 0.42, 0.57, 0.02, 0, 0, 0, 0, 0, 0, 0],
}
const order: Severity[] = ['Info', 'Warning', 'Error', 'Critical']
const series: Series[] = order.map(s => ({ name: s, color: sevColor[s], values: perMinute[s] }))
const total = (s: Severity) => perMinute[s].reduce((a, b) => a + b, 0)
const allTotal = order.reduce((a, s) => a + total(s), 0)
const k = (v: number) => (v >= 1 ? `${v.toFixed(1)}K` : `${Math.round(v * 1000)}`)

// Fields with their top values and share, like the Explore fields list.
type FieldDef = { name: string; values: [string, string][] }
const pinned: FieldDef[] = [
  { name: 'severity', values: [['Info', '71%'], ['Error', '17%'], ['Warning', '9%'], ['Critical', '3%']] },
  { name: 'subsystemName', values: [['blueptints-sink-api', '64%'], ['blueptints-sink-worker', '36%']] },
  { name: 'kubernetes.pod_name', values: [['blueptints-sink-api-7f9c6d-x2kqp', '22%'], ['blueptints-sink-api-7f9c6d-m8hzt', '19%'], ['blueptints-sink-worker-5b8d4-q7wlc', '14%']] },
]
const others: FieldDef[] = ['applicationName', 'http.status_code', 'http.method', 'http.route', 'trace_id', 'span_id', 'kubernetes.namespace_name', 'kubernetes.container_name', 'kubernetes.node_name', 'cloud.region', 'logger', 'thread', 'duration_ms', 'exception.type']
  .map(name => ({ name, values: [] }))
others[0].values = [['blueptints', '100%']]
others[1].values = [['200', '78%'], ['503', '13%'], ['500', '6%'], ['429', '3%']]

function Field({ def, defaultOpen = false }: { def: FieldDef; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="field">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}<strong title={def.name}>{def.name}</strong>{def.values.length > 0 && <Count>{def.values.length}</Count>}
      </button>
      {open && <div className="field-body">{def.values.length ? def.values.map(([v, share]) => <div key={v} className="logs-field-value"><span className="truncate" title={v}>{v}</span><small>{share}</small></div>) : <p className="empty">No values in this range</p>}</div>}
    </div>
  )
}

// Log rows, newest first. Errors and criticals sit inside the incident.
type Row = { n: number; time: string; severity: Severity; content: string; subsystem: string }
const raw: [string, Severity, string, string][] = [
  ['07:07:41.208', 'Info', 'POST /v2/sink/batch completed status=200 duration_ms=84 records=500', 'api'],
  ['07:06:58.913', 'Critical', 'Circuit breaker OPEN for upstream "inventory-store" after 50 consecutive failures', 'api'],
  ['07:06:58.402', 'Error', 'POST /v2/sink/batch failed status=503 duration_ms=30012 error="upstream timeout after 30s"', 'api'],
  ['07:06:31.771', 'Error', 'Consumer lag above threshold partition=7 lag=48211 group=sink-writers', 'worker'],
  ['07:05:47.090', 'Critical', 'Connection pool exhausted pool=pg-primary active=50 waiting=212', 'worker'],
  ['07:05:12.336', 'Error', 'Retry budget exceeded for job flush-batch attempt=5 error="connection reset by peer"', 'worker'],
  ['07:05:02.118', 'Error', 'POST /v2/sink/batch failed status=500 error="NullPointerException at BatchWriter.flush"', 'api'],
  ['07:04:48.655', 'Warning', 'Slow request POST /v2/sink/batch duration_ms=4120 threshold_ms=2000', 'api'],
  ['07:04:23.940', 'Warning', 'Heap usage 87% of limit after restart, GC pause 412ms', 'api'],
  ['07:04:12.004', 'Info', 'Deployment rolled out image=blueptints-sink:2.14.0 replicas=21', 'api'],
  ['07:03:55.517', 'Info', 'GET /healthz status=200 duration_ms=2', 'api'],
  ['07:02:19.282', 'Info', 'Flushed 500 records to storage in 61ms', 'worker'],
]
const rows: Row[] = raw.map(([t, severity, content, sub], i) => ({ n: i + 1, time: `17/12/2026 ${t}`, severity, content, subsystem: `blueptints-sink-${sub}` }))
const columns: Column<Row>[] = [
  { key: 'time', header: 'Timestamp', width: 190, render: r => <span className="logs-time"><i style={{ background: sevColor[r.severity] }} aria-hidden />{r.time}</span> },
  { key: 'sev', header: 'Severity', width: 90, render: r => <Tag tone={sevTone[r.severity]}>{r.severity}</Tag> },
  { key: 'content', header: 'Content', render: r => <code className="logs-content" title={r.content}>{r.content}</code> },
  { key: 'app', header: 'Application', width: 110, render: () => 'blueptints' },
  { key: 'sub', header: 'Subsystem', width: 180, render: r => <span className="truncate">{r.subsystem}</span> },
]

type Mode = 'Builder' | 'DataPrime' | 'AI Prompt'
type Tab = 'Overview' | 'Logs' | 'Templates'
export function Logs() {
  const [q, setQ] = useState(''), [fields, setFields] = useState(true), [mode, setMode] = useState<Mode>('Builder'), [tab, setTab] = useState<Tab>('Logs')
  const [query, setQuery] = useState('subsystemName:"blueptints-sink-api" AND NOT http.route:"/healthz"')
  const [cmp, setCmp] = useState<'No comparison' | 'Previous period'>('No comparison')
  const legend = useLegend(series)
  const match = (f: FieldDef) => f.name.toLowerCase().includes(q.trim().toLowerCase())
  const shownPinned = pinned.filter(match), shownOthers = others.filter(match)
  return (
    <>
      <Card>
        <div className="logs-query">
          <div className="row">
            <SegmentedControl label="Query mode" value={mode} segments={[{ value: 'Builder', icon: Hammer }, { value: 'DataPrime', icon: Code }, { value: 'AI Prompt', icon: Sparkles }]} onChange={setMode} />
            <span className="logs-dataset"><Database size={14} aria-hidden /><span className="query-chip">default/logs<button type="button" aria-label="Remove default/logs"><X size={14} aria-hidden /></button></span></span>
            <span className="grow" />
            <Select variant="field" label="Comparison" value={cmp} options={['No comparison', 'Previous period']} onChange={setCmp} />
          </div>
          <label className="logs-query-input">
            <span className="sr-only">Lucene query</span>
            <input value={query} onChange={e => setQuery(e.target.value)} spellCheck={false} />
            <span className="logs-query-lang">Lucene <ChevronDown size={14} aria-hidden /></span>
          </label>
          <div className="row">
            <Button icon={Plus}>Aggregate</Button><Button icon={Plus}>Group by</Button><span className="grow" />
            <Button variant="primary" icon={SendHorizontal}>Run</Button>
          </div>
        </div>
      </Card>
      <div className={`logs${fields ? '' : ' is-single'}`}>
        {fields && <Card flush>
          <div className="toolbar"><div className="row grow"><Title>Fields</Title><Count>{pinned.length + others.length}</Count></div><IconButton icon={PanelLeftClose} label="Hide fields" onClick={() => setFields(false)} /></div>
          <div className="fields" tabIndex={0} role="region" aria-label="Fields">
            <SearchInput value={q} onChange={setQ} placeholder="Search fields" width="100%" />
            {shownPinned.length > 0 && <small>Pinned fields ({shownPinned.length})</small>}
            {shownPinned.map((f, i) => <Field key={f.name} def={f} defaultOpen={i === 0} />)}
            {shownOthers.length > 0 && <small>All fields ({shownOthers.length})</small>}
            {shownOthers.map(f => <Field key={f.name} def={f} />)}
            {!shownPinned.length && !shownOthers.length && <p className="empty">No fields match your search</p>}
          </div>
        </Card>}
        <div className="stack">
          <Card header={<Title>Count all grouped by severity (1m)</Title>} actions={!fields && <Button icon={PanelLeftOpen} onClick={() => setFields(true)}>Show fields</Button>}>
            <TimeChart label="Logs per minute by severity" type="bar" series={legend.visible} xTicks={TIME} health={HEALTH_STRIP} yTicks={ticks({ '0': 0, '1K': 1, '2K': 2, '3K': 3, '4K': 4, '5K': 5 })} yMax={5} deployAt={DEPLOY} format={v => `${k(v)} logs`} />
            <Legend items={series.map(s => ({ ...s, label: `${s.name} ${k(total(s.name as Severity))}` }))} {...legend} onAll={undefined} />
          </Card>
          <Card flush>
            <div className="logs-tabs">
              <div className="logs-tab-list" role="tablist" aria-label="Results">
                {(['Overview', 'Logs', 'Templates'] as Tab[]).map(t => <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t}{t === 'Logs' && <Count>{k(allTotal)}</Count>}</button>)}
              </div>
              <span className="grow" />
              <Button variant="link" icon={Download}>Export</Button><Button variant="link" icon={Columns3}>Columns</Button><Button variant="link" icon={Settings2}>Options</Button>
            </div>
            {tab === 'Logs' && <DataTable dense label="Logs" columns={columns} rows={rows} rowKey={r => r.n} minWidth={760} />}
            {tab === 'Overview' && <div className="logs-overview">{order.map(s => <div key={s}><Tag tone={sevTone[s]}>{s}</Tag><strong>{k(total(s))}</strong><span>{((total(s) / allTotal) * 100).toFixed(1)}%</span></div>)}</div>}
            {tab === 'Templates' && <DataTable dense label="Log templates" columns={[{ key: 'c', header: 'Count', width: 80, align: 'right', render: (r: [string, string]) => r[0] }, { key: 't', header: 'Template', render: (r: [string, string]) => <code className="logs-content">{r[1]}</code> }]} rows={[['18.9K', 'POST /v2/sink/batch completed status=<*> duration_ms=<*> records=<*>'], ['3.2K', 'POST /v2/sink/batch failed status=<*> error=<*>'], ['1.1K', 'Slow request <*> duration_ms=<*> threshold_ms=<*>'], ['412', 'Connection pool exhausted pool=<*> active=<*> waiting=<*>']] as [string, string][]} rowKey={r => r[1]} minWidth={560} />}
          </Card>
        </div>
      </div>
    </>
  )
}
