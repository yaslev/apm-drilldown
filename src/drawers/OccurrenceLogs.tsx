import { useState } from 'react'
import { CircleAlert } from 'lucide-react'
import { SearchInput, Title } from '../components/controls'
import { DataTable, MetricTile, type Column } from '../components/data'
import { DrawerHeader, type DrawerTab } from '../components/Drawer'
import { Card, Grid, Panel, Toolbar } from '../components/layout'
import { Count, QueryChip, Tag, type Tone } from '../components/tags'
import { clockAt } from '../data/shared'
import type { SpanRow, Window } from '../data/errors'

/* Last level of the drilldown: the logs around one error occurrence, filtered by its service, operation
   and the same time window as the levels above. One line is the root cause; the lines before and after
   it give the context. All made up, and consistent with the occurrence (same time, trace ID, message). */

type Level = 'ERROR' | 'WARN' | 'INFO'
type Line = { time: string; level: Level; service: string; logger: string; traceId: string; message: string; root?: boolean }
const levelTone: Record<Level, Tone> = { ERROR: 'red', WARN: 'orange', INFO: 'blue' }

const ms = (time: string) => { const [, h, m, s] = time.match(/(\d\d):(\d\d):(\d\d\.\d+)/)!; return ((+h * 60 + +m) * 60 + +s) * 1000 }
const stamp = (t: number) => { const s = t / 1000; const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = (s % 60).toFixed(3).padStart(6, '0'); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${sec}` }
const other = (n: number) => ((0x9e3779b1 * (n + 7)) >>> 0).toString(16).padStart(8, '0') + ((0x85ebca6b * (n + 3)) >>> 0).toString(16).padStart(8, '0')

/** The lines for one occurrence: [offset in ms, level, logger, message, root?]. Another trace's line has a null logger owner. */
function script(o: SpanRow): [number, Level, string, string, boolean?, boolean?][] {
  const service = o.application
  if (o.operation === 'redis.client') return [
    [-1210, 'INFO', 'http', 'POST /api/v2/orders received (cart_id=c-48213)', false, true],
    [-420, 'INFO', 'http', 'GET /api/v2/orders/o-77120 received'],
    [-180, 'INFO', 'redis.client', 'acquiring connection from pool (active=49/50)'],
    [-41, 'WARN', 'redis.client', 'connection pool at limit (active=50/50, waiting=12)'],
    [1, 'ERROR', 'redis.client', 'ERR max number of clients reached', true],
    [2, 'ERROR', service, 'cache read failed for order o-77120: ERR max number of clients reached'],
    [4, 'WARN', service, 'falling back to catalog-db for order o-77120'],
    [Math.max(6, parseFloat(o.duration)), 'INFO', 'http', `GET /api/v2/orders/o-77120 completed status=<empty> duration=${o.duration}`],
    [860, 'INFO', 'http', 'GET /healthz completed status=200 duration=48µs', false, true],
  ]
  if (o.operation === 'SQS.ReceiveMessage') return [
    [-2600, 'INFO', 'sqs.consumer', 'polling queue order-events (max_messages=10, wait=20s)'],
    [-1900, 'INFO', 'http', 'POST /api/v2/checkout received', false, true],
    [-800, 'WARN', 'sqs.consumer', 'ReceiveMessage still waiting after 1.8s (queue=order-events)'],
    [1, 'ERROR', 'sqs.consumer', o.message, true],
    [3, 'WARN', service, 'order-events consumer restarting in 500ms'],
    [504, 'INFO', 'sqs.consumer', 'polling queue order-events (max_messages=10, wait=20s)'],
  ]
  if (o.operation === 'GET /healthz') return [
    [-950, 'INFO', 'http', 'GET /api/v2/catalog received', false, true],
    [-12, 'INFO', 'health', 'running dependency checks (redis, catalog-db, order-events)'],
    [-3, 'WARN', 'health', 'dependency redis: no response within 2ms'],
    [1, 'ERROR', 'health', 'health check failed: redis ERR max number of clients reached', true],
    [2, 'INFO', 'http', 'GET /healthz completed status=<empty>'],
    [640, 'INFO', 'http', 'GET /api/v2/catalog completed status=200 duration=31ms', false, true],
  ]
  // 500s on the storefront: the gateway logs the upstream failure that caused them.
  return [
    [-300, 'INFO', 'http', `${o.operation} received`],
    [-120, 'INFO', 'proxy', 'forwarding to orders-api (attempt 1/2)'],
    [-60, 'WARN', 'proxy', 'orders-api responded 503, retrying (attempt 2/2)'],
    [1, 'ERROR', 'proxy', 'upstream orders-api failed: ERR max number of clients reached (redis.client)', true],
    [2, 'ERROR', 'http', `${o.operation} completed status=500 duration=${o.duration}`],
    [700, 'INFO', 'http', 'GET /healthz completed status=200 duration=51µs', false, true],
  ]
}

function linesOf(o: SpanRow): Line[] {
  const t0 = ms(o.time)
  return script(o).map(([dt, level, logger, message, root, foreign], i) => ({
    time: stamp(t0 + dt), level, logger, message, root,
    service: logger === 'proxy' || o.application !== 'orders-api' ? o.application : 'orders-api',
    traceId: foreign ? other(i + t0) : o.traceId,
  }))
}

const columns: Column<Line>[] = [
  { key: 't', header: 'Timestamp', width: 110, render: l => <span className="nowrap">{l.time}</span> },
  { key: 'lvl', header: 'Level', width: 84, render: l => <Tag tone={levelTone[l.level]}>{l.level}</Tag> },
  { key: 'svc', header: 'Service', width: 130, render: l => l.service },
  { key: 'log', header: 'Logger', width: 110, render: l => <code>{l.logger}</code> },
  { key: 'trace', header: 'Trace ID', width: 140, render: l => <code className="truncate" title={l.traceId}>{l.traceId}</code> },
  { key: 'msg', header: 'Message', render: l => <span className={l.root ? 'log-root' : undefined}>{l.root && <Tag tone="red">Root cause</Tag>}{l.message}</span> },
]

function OccurrenceLogs({ occurrence: o, focus }: { occurrence: SpanRow; focus?: Window & { label?: string } }) {
  const [onlyTrace, setOnlyTrace] = useState(false), [q, setQ] = useState('')
  const lines = linesOf(o)
  const root = lines.find(l => l.root)!
  const shown = lines.filter(l => (!onlyTrace || l.traceId === o.traceId) && `${l.logger} ${l.message}`.toLowerCase().includes(q.trim().toLowerCase()))
  const window = focus ? (focus.label ?? `${clockAt(focus.from)} – ${clockAt(focus.to)}`) : 'Last 15 minutes'
  return (
    <>
      <DrawerHeader title={`Logs · ${o.operation}`} chips={<Tag tone={root.level === 'ERROR' ? 'red' : 'orange'}>{window}</Tag>} />
      <div className="drawer-body">
        {/* The query this view runs: same service, operation and window as the occurrence. */}
        <div className="wrap">
          <QueryChip parts={[{ text: 'service', kind: 'key' }, { text: '=', kind: 'op' }, { text: o.application, kind: 'value' }]} />
          <QueryChip parts={[{ text: 'operation', kind: 'key' }, { text: '=', kind: 'op' }, { text: o.operation, kind: 'value' }]} />
          <QueryChip parts={[{ text: 'time', kind: 'key' }, { text: 'in', kind: 'op' }, { text: window, kind: 'value' }]} />
        </div>
        <Panel>
          <Title>Occurrence</Title>
          <Grid min={180}><MetricTile name="Time" value={o.time.slice(11)} /><MetricTile name="Duration" value={o.duration} /><MetricTile name="Application" value={o.application} /><MetricTile name="Trace ID" value={o.traceId} /></Grid>
        </Panel>
        <div className="log-callout" role="note">
          <CircleAlert size={16} aria-hidden />
          <span><strong>Root cause</strong> {root.message}<span className="log-callout-meta">{root.logger} · {root.time} · trace {root.traceId}</span></span>
        </div>
        <Card flush fill>
          <Toolbar end={<label className="checkbox-row"><input type="checkbox" checked={onlyTrace} onChange={e => setOnlyTrace(e.target.checked)} />Only this trace</label>}>
            <Title>Logs</Title><Count>{shown.length}</Count><SearchInput value={q} onChange={setQ} placeholder="Search logs" width={260} />
          </Toolbar>
          <DataTable label="Logs around the occurrence" columns={columns} rows={shown} rowKey={(l, i) => `${l.time}-${i}`} fit minWidth={860}
            accent={l => l.root ? 'var(--status-critical)' : undefined} empty="No log lines match your search" />
        </Card>
      </div>
    </>
  )
}

/** Opened from an occurrence row of an error type, as one more tab in the same drawer. */
export const logsTab = (occurrence: SpanRow, focus?: Window & { label?: string }): DrawerTab => ({
  id: `logs-${occurrence.traceId}`,
  title: `Logs · ${occurrence.operation.length > 24 ? `${occurrence.operation.slice(0, 24)}…` : occurrence.operation} ${occurrence.time.slice(11, 19)}`,
  body: <OccurrenceLogs occurrence={occurrence} focus={focus} />,
})
