/* Made-up error data, shaped like the Coralogix API Errors view (two error groups, their operations,
   spans with application, duration and message). Counts are scaled to this page's incident and span
   times sit in its 07:00–07:15 range. No customer data. */
import { errorBars, successBars } from './service'

export type Operation = { name: string; method?: 'Get'; weight: number; color: string }
/** One occurrence. `time` is the clock time (HH:MM:SS.mmm) on RANGE_DATE; show it with `stamp`. */
export type SpanRow = { time: string; operation: string; method?: 'Get'; application: string; pod: string; duration: string; message: string; traceId: string }
export type ErrorGroup = {
  name: string; title: string; share: number; p95: string; first: string; last: string
  operations: Operation[]; spans: SpanRow[]
}

/** The service's six pods (Kubernetes, production). */
export const PODS = ['k2x7p', 'm8q4z', 'r5t9w', 'v3n6c', 'x7h2j', 'z4b8f'].map(s => `orders-api-6f9c7d8b4-${s}`)
export const MAXCLIENTS = 'ERR max number of clients reached'
const TIMEOUT = 'timeout acquiring Redis connection after 2000ms'
const HEALTHZ = 'readiness probe failed: redis unreachable'
const FALLBACK = 'fallback query to catalog-db timed out'
const EMPTY = 'empty response from cache layer'
// A made-up but stable trace ID per occurrence, so the same occurrence shows the same ID in the logs.
const traceOf = (time: string, operation: string) => { let h = 2166136261; for (const c of time + operation) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(16).padStart(8, '0') + ((h >>> 0) ^ 0x5bd1e995).toString(16).padStart(8, '0') }
const span = (time: string, operation: string, duration: string, message: string, pod: number, method?: 'Get'): SpanRow =>
  ({ time, operation, method, application: 'orders-api', pod: PODS[pod], duration, message, traceId: traceOf(time, operation) })

export const errorGroups: ErrorGroup[] = [
  {
    // Redis refuses new clients: calls that need the cache come back with no status at all.
    name: 'Empty Status Code', title: 'empty status code', share: 0.9, p95: '9.62s', first: '07:04:21', last: '07:07:04',
    operations: [
      { name: 'redis.client', weight: 62, color: 'var(--c-red-500)' }, { name: 'GET /healthz', weight: 18, color: 'var(--c-pink-400)' },
      { name: 'SELECT', weight: 12, color: 'var(--c-orange-400)' }, { name: 'SET', weight: 5, color: 'var(--c-yellow-400)' },
      { name: 'ping', weight: 3, color: 'var(--c-magenta-300)' },
    ],
    spans: [
      span('07:07:04.218', 'redis.client', '1.12ms', MAXCLIENTS, 4), span('07:06:52.904', 'redis.client', '0.98ms', MAXCLIENTS, 1),
      span('07:06:41.377', 'GET /healthz', '2.00s', HEALTHZ, 5), span('07:06:30.115', 'SELECT', '9.61s', FALLBACK, 2),
      span('07:06:18.642', 'redis.client', '1.31ms', MAXCLIENTS, 0), span('07:05:57.380', 'redis.client', '1.04ms', MAXCLIENTS, 3),
      span('07:05:44.019', 'SELECT', '8.92s', FALLBACK, 5), span('07:05:31.556', 'GET /healthz', '2.00s', HEALTHZ, 1),
      span('07:05:19.733', 'redis.client', '1.27ms', MAXCLIENTS, 4), span('07:05:03.412', 'redis.client', '1.09ms', MAXCLIENTS, 2),
      span('07:04:47.290', 'redis.client', '2.00s', TIMEOUT, 0), span('07:04:21.508', 'redis.client', '2.00s', TIMEOUT, 3),
    ],
  },
  {
    // Requests whose cache read failed and whose database fallback did not save them.
    name: '500: Internal Server Error', title: '500: Internal Server Error', share: 0.1, p95: '4.66s', first: '07:04:55', last: '07:06:58',
    operations: [
      { name: 'GET /api/v2/orders', method: 'Get', weight: 70, color: 'var(--c-red-800)' },
      { name: 'GET /api/v2/catalog', method: 'Get', weight: 30, color: 'var(--c-red-300)' },
    ],
    spans: [
      span('07:06:58.660', 'GET /api/v2/catalog', '4.12s', EMPTY, 1, 'Get'), span('07:06:26.081', 'GET /api/v2/orders', '3.87s', EMPTY, 4, 'Get'),
      span('07:05:48.233', 'GET /api/v2/orders', '4.66s', EMPTY, 0, 'Get'), span('07:05:03.415', 'GET /api/v2/orders', '1.02s', EMPTY, 2, 'Get'),
      span('07:04:55.947', 'GET /api/v2/catalog', '2.21s', TIMEOUT, 5, 'Get'),
    ],
  },
]

/** Errors per minute for a group (one value per Throughput bar). */
export const perMinute = (g: ErrorGroup): number[] => g === errorGroups[errorGroups.length - 1]
  ? errorBars.map((v, i) => Math.round(v * 1000) - errorGroups.slice(0, -1).reduce((a, o) => a + perMinute(o)[i], 0))
  : errorBars.map(v => Math.round(v * 1000 * g.share))
export const countOf = (g: ErrorGroup) => perMinute(g).reduce((a, b) => a + b, 0)
/** Errors per minute for each operation of a group. */
export const perOperation = (g: ErrorGroup) => {
  const all = g.operations.reduce((a, o) => a + o.weight, 0)
  // The biggest operation takes the rounding remainder, so operations add up to the group's count.
  const parts = g.operations.slice(1).map(o => ({ ...o, values: perMinute(g).map(v => Math.round(v * o.weight / all)) }))
  return [{ ...g.operations[0], values: perMinute(g).map((v, i) => v - parts.reduce((a, p) => a + p.values[i], 0)) }, ...parts]
}
export const findGroup = (name: string) => errorGroups.find(g => g.name === name) ?? errorGroups[0]

/* Time windows. A window is a 0–1 stretch of the 07:00–07:15 range (from incidentFocus). Every level of the
   drilldown counts it the same way, so numbers match from the timeline down to the logs. */
export type Window = { from: number; to: number }
const N = errorBars.length
/** The per-minute bars that overlap the window (all of them without one). */
export const minutesIn = (w?: Window) => w ? errorBars.map((_, i) => i).filter(i => i + 1 > w.from * N + 1e-9 && i < w.to * N - 1e-9) : errorBars.map((_, i) => i)
const sumAt = (v: number[], w?: Window) => minutesIn(w).reduce((a, i) => a + v[i], 0)
export const countIn = (g: ErrorGroup, w?: Window) => w ? sumAt(perMinute(g), w) : countOf(g)
export const errorsIn = (w?: Window) => errorGroups.reduce((a, g) => a + countIn(g, w), 0)
export const requestsIn = (w?: Window) => Math.round(sumAt(successBars, w) * 1000) + errorsIn(w)
export const rateIn = (w?: Window) => +(errorsIn(w) / requestsIn(w) * 100).toFixed(1)
/** Minutes since 07:00 of a span time like "12/17/2026 07:05:25.208". */
const minuteOf = (time: string) => { const [, h, m, sec] = time.match(/(\d\d):(\d\d):(\d\d(?:\.\d+)?)/)!; return (+h - 7) * 60 + +m + +sec / 60 }
export const spansIn = (g: ErrorGroup, w?: Window) => w ? g.spans.filter(s => { const m = minuteOf(s.time) / N; return m >= w.from && m < w.to }) : g.spans
