/* Made-up error data, shaped like the Coralogix API Errors view (two error groups, their operations,
   spans with application, duration and message). Counts are scaled to this page's incident and span
   times sit in its 07:00–07:15 range. No customer data. */
import { errorBars, successBars, totalErrors } from './service'

export type Operation = { name: string; method?: 'Get'; weight: number; color: string }
export type SpanRow = { time: string; operation: string; method?: 'Get'; application: string; duration: string; message: string; traceId: string }
export type ErrorGroup = {
  name: string; title: string; share: number; p95: string; first: string; last: string
  operations: Operation[]; spans: SpanRow[]
}

const MAINT = 'ERR max number of clients reached'
const CANCELED = 'operation error SQS: ReceiveMessage, context deadline exceeded'
// A made-up but stable trace ID per occurrence, so the same occurrence shows the same ID in the logs.
const traceOf = (time: string, operation: string) => { let h = 2166136261; for (const c of time + operation) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(16).padStart(8, '0') + ((h >>> 0) ^ 0x5bd1e995).toString(16).padStart(8, '0') }
const span = (time: string, operation: string, duration: string, message = '', application = 'orders-api', method?: 'Get'): SpanRow => ({ time: `12/17/2026 ${time}`, operation, method, application, duration, message, traceId: traceOf(time, operation) })

export const errorGroups: ErrorGroup[] = [
  {
    name: 'Empty Status Code', title: 'empty status code', share: 99 / 104, p95: '9.62s', first: '12/10/2026 13:43', last: '12/17/2026 07:14',
    operations: [
      { name: 'GET /healthz', weight: 35, color: 'var(--c-red-800)' }, { name: 'SELECT', weight: 30, color: 'var(--c-red-500)' },
      { name: 'redis.client', weight: 10, color: 'var(--c-red-300)' }, { name: 'SQS.GetQueueAttributes', weight: 7, color: 'var(--c-pink-400)' },
      { name: 'ping', weight: 6, color: 'var(--c-orange-400)' }, { name: 'WITH', weight: 3, color: 'var(--c-yellow-400)' },
      { name: 'SET', weight: 3, color: 'var(--c-magenta-300)' }, { name: 'SQS.ReceiveMessage', weight: 2, color: 'var(--c-pink-600)' },
    ],
    spans: [
      span('07:14:12.555', 'GET /healthz', '52µs'), span('07:12:05.695', 'redis.client', '3.28ms', MAINT),
      span('07:06:53.643', 'GET /healthz', '57µs'), span('07:06:50.632', 'redis.client', '1.04ms', MAINT),
      span('07:06:47.532', 'SQS.ReceiveMessage', '4.78s', CANCELED), span('07:06:22.919', 'GET /healthz', '60µs'),
      span('07:06:14.692', 'redis.client', '409µs', MAINT), span('07:05:56.381', 'redis.client', '2.39ms', MAINT),
      span('07:05:34.419', 'GET /healthz', '61µs'), span('07:05:25.208', 'redis.client', '1.03ms', MAINT),
      span('07:05:21.658', 'SQS.ReceiveMessage', '2.03s', CANCELED), span('07:05:06.829', 'SQS.ReceiveMessage', '16.28s', CANCELED),
      span('07:04:52.458', 'GET /healthz', '53µs'), span('07:04:41.556', 'redis.client', '330µs', MAINT),
      span('07:04:33.321', 'redis.client', '944µs', MAINT), span('07:04:26.256', 'redis.client', '1.1ms', MAINT),
      span('07:04:19.267', 'GET /healthz', '69µs'),
    ],
  },
  {
    name: '500: Internal Server Error', title: '500: Internal Server Error', share: 5 / 104, p95: '10s', first: '12/10/2026 13:43', last: '12/17/2026 07:06',
    operations: [
      { name: 'GET /api/v2/orders', method: 'Get', weight: 2, color: 'var(--c-red-800)' },
      { name: 'GET /api/v2/catalog/{store_id}/products/{product_id}/availability', method: 'Get', weight: 1, color: 'var(--c-red-400)' },
      { name: 'GET /api/v2/carts/{cart_id}/items/{item_id}/pricing', method: 'Get', weight: 1, color: 'var(--c-orange-400)' },
      { name: 'GET /api/v2/filters/products', method: 'Get', weight: 1, color: 'var(--c-yellow-400)' },
    ],
    spans: [
      span('07:06:41.000', 'GET /api/v2/catalog/{store_id}/products/{product_id}/availability', '37.33s', '', 'storefront-gateway', 'Get'),
      span('07:06:16.538', 'GET /api/v2/filters/products', '269.07ms', '', 'storefront-gateway', 'Get'),
      span('07:05:44.968', 'GET /api/v2/orders', '615.18ms', '', 'storefront-gateway', 'Get'),
      span('07:05:15.526', 'GET /api/v2/carts/{cart_id}/items/{item_id}/pricing', '222.79ms', '', 'storefront-gateway', 'Get'),
      span('07:05:14.845', 'GET /api/v2/orders', '638.37ms', '', 'storefront-gateway', 'Get'),
      span('07:04:48.112', 'GET /api/v2/orders', '1.02s', '', 'storefront-gateway', 'Get'),
    ],
  },
]

/** Errors per minute for a group (one value per Throughput bar). */
export const perMinute = (g: ErrorGroup) => errorBars.map(v => Math.round(v * 1000 * g.share))
export const countOf = (g: ErrorGroup) => Math.round(totalErrors * g.share)
/** Errors per minute for each operation of a group. */
export const perOperation = (g: ErrorGroup) => {
  const all = g.operations.reduce((a, o) => a + o.weight, 0)
  return g.operations.map(o => ({ ...o, values: perMinute(g).map(v => Math.round(v * o.weight / all)) }))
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
