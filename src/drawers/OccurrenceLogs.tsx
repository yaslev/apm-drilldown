import { useRef, useState } from 'react'
import { CircleAlert } from 'lucide-react'
import { SearchInput, Title } from '../components/controls'
import { DataTable, MetricTile, type Column } from '../components/data'
import { DrawerHeader, type DrawerTab } from '../components/Drawer'
import { Card, Grid, Panel, Toolbar } from '../components/layout'
import { Count, Tag, type Tone } from '../components/tags'
import { FilterBar } from '../components/FilterBar'
import { DEPLOY_VERSION, RANGE_DATE, RANGE_MINUTES, ROLLBACK_VERSION, clockAt, stamp } from '../data/shared'
import { MAXCLIENTS, type SpanRow, type Window } from '../data/errors'

/* Last level of the drilldown: one pod's logs around one error occurrence, for the same time window as the
   levels above plus the minute before it, so what led up to the error is in view. The lines tell the incident:
   deploy v2.14.0, the Redis pool disabled, connected_clients climbing to the 10,000 limit, Redis refusing new
   clients, the failed requests, then the rollback to v2.13.2. Lines of this occurrence's trace carry its trace ID. */

type Level = 'ERROR' | 'WARN' | 'INFO'
/** `root`: where this request failed. `step`: the line is evidence for the likely cause, in the order the callout lists it. */
type Line = { ms: number; level: Level; logger: string; traceId: string; message: string; root?: boolean; step?: string }
const levelTone: Record<Level, Tone> = { ERROR: 'red', WARN: 'orange', INFO: 'blue' }

const msOf = (clock: string) => { const [h, m, s] = clock.split(':'); return ((+h * 60 + +m) * 60 + +s) * 1000 }
const clockOf = (ms: number) => { const s = ms / 1000; return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${(s % 60).toFixed(3).padStart(6, '0')}` }
const START = msOf('07:00:00')
/** Another request's trace ID, made up but stable. */
const other = (n: number) => ((0x9e3779b1 * (n + 7)) >>> 0).toString(16).padStart(8, '0') + ((0x85ebca6b * (n + 3)) >>> 0).toString(16).padStart(8, '0')
const NONE = '-'

/** What the pod logs whatever the occurrence: the release, the pool change, Redis filling up, the rollback. */
const background = (): Line[] => [
  { ms: msOf('07:04:02.118'), level: 'INFO', logger: 'deploy', traceId: NONE, message: `Deployment ${DEPLOY_VERSION} rolled out to 6/6 pods`, step: `${DEPLOY_VERSION} is deployed` },
  { ms: msOf('07:04:02.940'), level: 'INFO', logger: 'app', traceId: NONE, message: `orders-api ${DEPLOY_VERSION} started in 3.1s` },
  { ms: msOf('07:04:41.207'), level: 'WARN', logger: 'redis.client', traceId: NONE, message: 'redis.client pool disabled, creating new connection per request', step: 'It opens a new connection per request' },
  { ms: msOf('07:04:58.630'), level: 'WARN', logger: 'redis.client', traceId: NONE, message: 'redis connected_clients=9,412 (limit 10,000)', step: 'Connections pile up' },
  { ms: msOf('07:05:00.214'), level: 'WARN', logger: 'redis.client', traceId: NONE, message: 'redis connected_clients=10,000 (limit 10,000), new clients rejected', step: 'Redis hits its 10,000 limit' },
  { ms: msOf('07:05:41.902'), level: 'WARN', logger: 'http', traceId: NONE, message: 'retrying cache reads: 1,240 retries/s, CPU 92%' },
  { ms: msOf('07:06:33.475'), level: 'ERROR', logger: 'redis.client', traceId: other(1), message: MAXCLIENTS },
  { ms: msOf('07:07:00.310'), level: 'INFO', logger: 'deploy', traceId: NONE, message: `Rollback to ${ROLLBACK_VERSION} started`, step: `Rollback to ${ROLLBACK_VERSION}` },
  { ms: msOf('07:07:08.951'), level: 'INFO', logger: 'deploy', traceId: NONE, message: `Rollback to ${ROLLBACK_VERSION} complete on 6/6 pods, Redis pool enabled (max 50 connections)` },
  { ms: msOf('07:07:20.004'), level: 'INFO', logger: 'redis.client', traceId: NONE, message: 'redis connected_clients=312 (limit 10,000)', step: 'Connections drop, errors stop (confirms the cause)' },
]

/** The occurrence's own trace: the request, the Redis error that caused it, and how it failed. */
function trace(o: SpanRow): Line[] {
  const t = msOf(o.time), id = o.traceId, dur = parseFloat(o.duration) * (o.duration.endsWith('ms') ? 1 : 1000)
  const line = (dt: number, level: Level, logger: string, message: string, root?: boolean): Line => ({ ms: t + dt, level, logger, traceId: id, message, root })
  const refused = (dt: number) => line(dt, 'ERROR', 'redis.client', MAXCLIENTS, true)
  if (o.message.startsWith('timeout')) return [
    line(-2004, 'INFO', 'http', 'GET /api/v2/orders/o-41872 received'),
    line(-2001, 'INFO', 'redis.client', 'opening new connection to session-cache:6379'),
    line(0, 'ERROR', 'redis.client', `${o.message} (connected_clients=8,9${String(t % 100).padStart(2, '0')})`, true),
    line(2, 'ERROR', 'http', 'GET /api/v2/orders/o-41872 failed: empty response from cache layer'),
  ]
  // SET and ping are cache calls too: refused the same way.
  if (['redis.client', 'SET', 'ping'].includes(o.operation)) return [
    line(-58, 'INFO', 'http', 'GET /api/v2/orders/o-77120 received'),
    line(-2, 'INFO', 'redis.client', 'opening new connection to session-cache:6379'),
    refused(0),
    line(3, 'ERROR', 'http', 'GET /api/v2/orders failed: empty response from cache layer'),
    line(4, 'INFO', 'http', `GET /api/v2/orders/o-77120 completed status=<empty> duration=${o.duration}`),
  ]
  if (o.operation === 'GET /healthz') return [
    line(-dur, 'INFO', 'health', 'readiness probe: checking redis, catalog-db'),
    refused(-dur + 1),
    line(0, 'ERROR', 'health', `${o.message} after ${o.duration}`),
  ]
  if (o.operation === 'SELECT') return [
    line(-dur - 3, 'INFO', 'http', 'GET /api/v2/catalog/s-12/products received'),
    refused(-dur - 1),
    line(-dur, 'WARN', 'cache', 'cache unavailable, falling back to catalog-db'),
    line(0, 'ERROR', 'db', `${o.message} after ${o.duration}`),
  ]
  // 500s: the cache read was refused and the fallback did not save the request.
  return [
    line(-dur, 'INFO', 'http', `${o.operation} received`),
    refused(-dur + 2),
    line(-2, 'ERROR', 'http', `${o.operation} failed: ${o.message}`),
    line(0, 'INFO', 'http', `${o.operation} completed status=500 duration=${o.duration}`),
  ]
}

/** The window with a minute of context on each side (so the deploy before it and the rollback after it show), in ms since midnight. */
const range = (focus?: Window) => {
  const from = focus ? Math.max(0, focus.from * RANGE_MINUTES - 1) : 0, to = focus ? Math.min(RANGE_MINUTES, focus.to * RANGE_MINUTES + 1) : RANGE_MINUTES
  return { from: START + from * 60000, to: START + to * 60000, label: `${clockAt(from / RANGE_MINUTES)} – ${clockAt(to / RANGE_MINUTES)}` }
}

const columns = (pod: string, picked: number | null): Column<Line>[] => [
  { key: 't', header: 'Timestamp', width: 180, render: l => <span className="nowrap">{stamp(clockOf(l.ms))}</span> },
  { key: 'lvl', header: 'Level', width: 84, render: l => <Tag tone={levelTone[l.level]}>{l.level}</Tag> },
  { key: 'pod', header: 'Pod', width: 210, render: () => <code className="truncate" title={pod}>{pod}</code> },
  { key: 'log', header: 'Logger', width: 120, render: l => <code>{l.logger}</code> },
  { key: 'trace', header: 'Trace ID', width: 140, render: l => <code className="truncate" title={l.traceId}>{l.traceId}</code> },
  // Same style as the error type's Message column: ERROR lines in red, every message wraps instead of being cut.
  { key: 'msg', header: 'Message', render: l => <span className={[l.root || l.ms === picked ? 'log-root' : '', 'log-message'].join(' ')}>{l.root && <Tag tone="red">Failed here</Tag>}<span className={l.level === 'ERROR' ? 'error-message' : undefined}>{l.message}</span></span> },
]

function OccurrenceLogs({ occurrence: o, focus }: { occurrence: SpanRow; focus?: Window & { label?: string } }) {
  const [onlyTrace, setOnlyTrace] = useState(false), [q, setQ] = useState(''), [picked, setPicked] = useState<number | null>(null)
  const table = useRef<HTMLDivElement>(null)
  const r = range(focus)
  const lines = [...background(), ...trace(o)].filter(l => l.ms >= r.from && l.ms < r.to).sort((a, b) => a.ms - b.ms)
  const shown = lines.filter(l => (!onlyTrace || l.traceId === o.traceId) && `${l.logger} ${l.message}`.toLowerCase().includes(q.trim().toLowerCase()))
  // The evidence for the likely cause, in time order: the lines that show the change, its effect, this request failing, and the fix.
  const steps = lines.filter(l => l.step || l.root).map(l => ({ line: l, text: l.root ? (o.message.startsWith('timeout') ? 'This request times out waiting for a connection' : 'This request is refused') : l.step! }))
  const show = (l: Line) => {
    setOnlyTrace(false); setQ(''); setPicked(l.ms)
    requestAnimationFrame(() => table.current?.querySelectorAll('tbody tr')[lines.indexOf(l)]?.scrollIntoView({ block: 'center', behavior: 'smooth' }))
  }
  const window = focus?.label ?? `${clockAt(0)} – ${clockAt(1)}`
  return (
    <>
      <DrawerHeader title={`Logs · ${o.operation}`} range={`${RANGE_DATE} ${r.label}`} chips={<Tag tone="red">{window}</Tag>} />
      <div className="drawer-body">
        {/* The log search this tab runs: the occurrence's service and pod. Its time is the header's time range (the window with a minute either side). */}
        <FilterBar initial={[['Service', o.application], ['Pod', o.pod]]} />
        <Panel>
          <Title>Occurrence</Title>
          <Grid min={180}><MetricTile name="Time" value={stamp(o.time)} /><MetricTile name="Duration" value={o.duration} /><MetricTile name="Pod" value={o.pod} /><MetricTile name="Trace ID" value={o.traceId} /></Grid>
        </Panel>
        {/* A likely cause, not a fact: each step is a log line below, and the rollback making the errors stop is what confirms it. */}
        <div className="log-callout" role="note">
          <CircleAlert size={16} aria-hidden />
          <div>
            <strong className="log-callout-title">Likely cause: release {DEPLOY_VERSION} overloaded the cache <Tag>Suggested</Tag></strong>
            <span className="log-callout-meta">After the 07:04 release, orders-api stopped reusing its connections to the cache (Redis) and opened a new one for every request. At 07:05 the cache reached its limit of 10,000 connections and turned new ones away, and requests failed. {o.message.startsWith('timeout') ? 'This request failed just before that: the cache was already so busy it waited 2 seconds for a connection and gave up.' : 'This request is one of them.'} The rollback at 07:07 fixed it. Click a step to see its log line.</span>
            <ol className="log-steps">
              {steps.map(({ line: l, text }) => (
                <li key={l.ms}><button type="button" className={l.ms === picked ? 'is-picked' : undefined} onClick={() => show(l)}>
                  <time>{clockOf(l.ms).slice(0, 8)}</time><span>{text}</span>
                </button></li>
              ))}
            </ol>
          </div>
        </div>
        <Card flush fill>
          <Toolbar end={<label className="checkbox-row"><input type="checkbox" checked={onlyTrace} onChange={e => setOnlyTrace(e.target.checked)} />Only this trace</label>}>
            <Title>Logs</Title><Count>{shown.length}</Count><SearchInput value={q} onChange={setQ} placeholder="Search logs" width={260} />
          </Toolbar>
          <div ref={table} className="log-table">
            <DataTable label="Logs around the occurrence" columns={columns(o.pod, picked)} rows={shown} rowKey={(l, i) => `${l.ms}-${i}`} fit minWidth={1000}
              accent={l => l.ms === picked ? 'var(--status-warning)' : l.root ? 'var(--status-critical)' : l.traceId === o.traceId ? 'var(--border-strong, var(--text-secondary))' : undefined} empty="No log lines match your search" />
          </div>
        </Card>
      </div>
    </>
  )
}

/** Opened from an occurrence row of an error type, as one more tab in the same drawer. */
export const logsTab = (occurrence: SpanRow, focus?: Window & { label?: string }): DrawerTab => ({
  id: `logs-${occurrence.traceId}`,
  title: `Logs · ${occurrence.operation.length > 24 ? `${occurrence.operation.slice(0, 24)}…` : occurrence.operation} ${occurrence.time.slice(0, 8)}`,
  body: <OccurrenceLogs occurrence={occurrence} focus={focus} />,
})
