import type { HealthLevel, HealthSpan } from '../components/HealthStrip'
export const TIME = ['07:00:00', '07:05:00', '07:10:00', '07:15:00'].map((label, i) => ({ at: i / 3, label }))
export const ticks = (o: Record<string, number>) => Object.entries(o).map(([label, at]) => ({ label, at }))
/** Scales and shifts one hand-drawn line into a family of related lines. */
export const shift = (v: number[], by: number, scale = 1) => v.map(n => +(n * scale + by).toFixed(2))

/* ---- One incident behind every chart, count and log line in the 07:00–07:15 range ----
   07:04:00 deploy v2.14.0 creates a new Redis client per request instead of reusing the pool.
   07:04–07:05 Warning: Redis connections climb, P95 latency rises, first errors.
   07:05–07:07 Critical: Redis hits maxclients (10,000), "ERR max number of clients reached", empty responses and 500s,
   error rate 10.2% (critical > 5%), P95 about 9.6s, CPU 92% from retries.
   07:07:00 rollback to v2.13.2: connections drop, error rate back under 1%, healthy again. */
export const RANGE_MINUTES = 15
export const RANGE_DATE = 'Dec 17, 2026'
export const DEPLOY = 4 / RANGE_MINUTES
export const ROLLBACK = 7 / RANGE_MINUTES
export const DEPLOY_VERSION = 'v2.14.0', ROLLBACK_VERSION = 'v2.13.2'
/** The two releases on every time axis: the bad deploy and the rollback that ended the incident. */
export const RELEASES = [
  { at: DEPLOY, kind: 'Deploy' as const, version: DEPLOY_VERSION },
  { at: ROLLBACK, kind: 'Rollback' as const, version: ROLLBACK_VERSION },
]
export const INCIDENTS: { from: number; to: number; level: Exclude<HealthLevel, 'Healthy'> }[] = [{ from: 4, to: 5, level: 'Warning' }, { from: 5, to: 7, level: 'Critical' }]
export const HEALTH_STRIP: HealthSpan[] = INCIDENTS.map(i => ({ from: i.from / RANGE_MINUTES, to: i.to / RANGE_MINUTES, level: i.level }))

/** Clock time (HH:MM:SS) at a 0–1 position in the range. */
export const clockAt = (at: number) => {
  const s = Math.round((7 * 60 + at * RANGE_MINUTES) * 60)
  return [s / 3600, (s / 60) % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':')
}
export const describeSpan = (s: HealthSpan) => `${s.level} · ${clockAt(s.from)} – ${clockAt(s.to)}`

/** How bad it is at a 0–1 position: 0 healthy, 0.45 warning, 1 critical, easing in and out over half a minute. */
export function severity(at: number) {
  const m = at * RANGE_MINUTES
  return INCIDENTS.reduce((worst, i) => {
    // Nothing breaks before an incident starts; after it ends the series takes half a minute to recover.
    if (m < i.from) return worst
    const d = m > i.to ? m - i.to : 0
    return Math.max(worst, (i.level === 'Critical' ? 1 : 0.45) * Math.max(0, 1 - d / 0.5))
  }, 0)
}
/** Position of point i of n: line points sit on the minutes, bars in the middle of their minute. */
export const positionOf = (i: number, n: number, bar = false) => bar ? (i + 0.5) / n : n > 1 ? i / (n - 1) : 0
const wiggle = (i: number, seed: number) => (Math.sin(i * 1.7 + seed * 2.3) + Math.sin(i * 0.63 + seed * 5.1)) / 2

type CurveOpts = { base: number; peak: number; n?: number; bar?: boolean; seed?: number; noise?: number; digits?: number }
/** A line (or one value per bar) that sits at `base` while healthy and moves toward `peak` in the warning and critical windows. */
export function curve({ base, peak, n = 16, bar = false, seed = 1, noise = 0.06, digits = 2 }: CurveOpts) {
  return Array.from({ length: n }, (_, i) => {
    const v = (base + (peak - base) * severity(positionOf(i, n, bar))) * (1 + noise * wiggle(i, seed))
    return +Math.max(0, v).toFixed(digits)
  })
}
/** Keeps a hand-drawn series' level and length, but puts its bad stretch in the warning and critical windows. `factor` > 1 rises, < 1 drops. */
export const align = (values: number[], factor: number, opts: { bar?: boolean; seed?: number; cap?: number } = {}) => {
  const base = values.reduce((a, b) => a + b, 0) / values.length
  return curve({ base, peak: base * factor, n: values.length, bar: opts.bar, seed: opts.seed ?? values.length }).map(v => opts.cap ? Math.min(v, opts.cap) : v)
}

/** The warning or critical stretch around a 0–1 position, as a chart highlight with its label; just that minute when it is healthy. */
export function incidentFocus(at: number) {
  const m = at * RANGE_MINUTES
  const inc = INCIDENTS.find(i => m >= i.from && m < i.to)
  const from = (inc ? inc.from : Math.floor(m)) / RANGE_MINUTES, to = (inc ? inc.to : Math.floor(m) + 1) / RANGE_MINUTES
  return { from, to, label: `${inc ? `${inc.level} ` : ''}${clockAt(from)} – ${clockAt(to)}`, level: inc?.level }
}

/** The service's five transactions, made up, used by the Transactions section and the latency policy drawer. */
export const TRANSACTIONS = ['GET /api/v2/orders', 'POST /api/v2/checkout', 'GET /api/v2/catalog', 'Billing/Process', 'MySQL Find'] as const
/** Every full timestamp on every screen uses this one format (one timezone, UTC): "Dec 17, 2026 07:05:03". */
export const stamp = (clock: string) => `${RANGE_DATE} ${clock}`
/** Latency in seconds, for axes and tooltips: "45ms" under a second, "9.6s" above. */
export const secs = (v: number) => v < 1 ? `${Math.round(v * 1000)}ms` : `${+v.toFixed(1)}s`
/** A snapshot's time range in the one timestamp format: "Dec 17, 2026 07:05:00 – 07:07:00". */
export const rangeOf = (w: { from: number; to: number }) => `${RANGE_DATE} ${clockAt(w.from)} – ${clockAt(w.to)}`
