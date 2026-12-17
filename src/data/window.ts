/* A chart axis for one time window (the minutes a timeline point or red bar was clicked for).
   Charts in the snapshot drawer show only these minutes; deploy mark and health strip are cut to them. */
import type { HealthSpan } from '../components/HealthStrip'
import { DEPLOY, HEALTH_STRIP, RANGE_MINUTES, ROLLBACK, TIME } from './shared'
import { minutesIn, type Window } from './errors'

const label = (minute: number) => `07:${String(minute).padStart(2, '0')}:00`

export function windowAxis(w?: Window) {
  if (!w) return { toPage: (p: number) => p, cut: (v: number[]) => v, xTicks: TIME, deployAt: DEPLOY as number | undefined, rollbackAt: ROLLBACK as number | undefined, health: HEALTH_STRIP }
  const mins = minutesIn(w), start = mins[0], len = mins.length
  const at = (p: number) => (p * RANGE_MINUTES - start) / len
  const d = at(DEPLOY), r = at(ROLLBACK)
  return {
    /** A point on this chart (0–1) as a point on the page's 15 minutes, for the health strip's hover. */
    toPage: (p: number) => (start + p * len) / RANGE_MINUTES,
    cut: (v: number[]) => mins.map(i => v[i]),
    xTicks: Array.from({ length: len + 1 }, (_, k) => ({ at: k / len, label: label(start + k) })),
    deployAt: d >= 0 && d <= 1 ? d : undefined,
    rollbackAt: r >= 0 && r <= 1 ? r : undefined,
    health: HEALTH_STRIP.map(s => ({ ...s, from: Math.max(0, at(s.from)), to: Math.min(1, at(s.to)) })).filter(s => s.to > s.from) as HealthSpan[],
  }
}
