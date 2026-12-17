import type { HealthLevel } from '../components/HealthStrip'
import { INCIDENTS, RANGE_MINUTES, clockAt, incidentFocus } from './shared'
import { rateIn } from './errors'

/* The health of the whole service at any moment of the range, as the health strip's hover shows it.
   Same numbers as the Health timeline's points and the drawers they open. */
export type PolicyState = { name: string; value: string; level: HealthLevel }
export type HealthMoment = { time: string; level: HealthLevel; stretch: string; policies: PolicyState[] }

const rate = (minute: number) => `${rateIn(incidentFocus(minute / RANGE_MINUTES))}%`
const byLevel: Record<HealthLevel, () => PolicyState[]> = {
  Healthy: () => [
    { name: 'Error rate', value: '2.1%', level: 'Healthy' }, { name: 'P95 latency', value: '450µs', level: 'Healthy' },
    { name: 'CPU', value: '41%', level: 'Healthy' }, { name: 'Memory', value: '62%', level: 'Healthy' }, { name: 'Incidents', value: 'None open', level: 'Healthy' },
  ],
  Warning: () => [
    { name: 'Error rate', value: rate(4.7), level: 'Warning' }, { name: 'P95 latency', value: '470µs', level: 'Warning' },
    { name: 'Incidents', value: '1 open P2', level: 'Warning' }, { name: 'CPU', value: '68%', level: 'Healthy' }, { name: 'Memory', value: '71%', level: 'Healthy' },
  ],
  Critical: () => [
    { name: 'Error rate', value: rate(5.2), level: 'Critical' }, { name: 'CPU', value: '92%', level: 'Critical' },
    { name: 'P95 latency', value: '620µs', level: 'Critical' }, { name: 'Incidents', value: '2 open P1', level: 'Critical' }, { name: 'Memory', value: '85%', level: 'Warning' },
  ],
}

/** The service's health at a 0–1 position: its level, the stretch it belongs to and every policy's value. */
export function healthAt(at: number): HealthMoment {
  const m = at * RANGE_MINUTES
  const inc = INCIDENTS.find(i => m >= i.from && m < i.to)
  const level: HealthLevel = inc?.level ?? 'Healthy'
  const before = [...INCIDENTS].reverse().find(i => i.to <= m), after = INCIDENTS.find(i => i.from > m)
  const from = inc ? inc.from : before ? before.to : 0, to = inc ? inc.to : after ? after.from : RANGE_MINUTES
  return { time: clockAt(at), level, stretch: `${clockAt(from / RANGE_MINUTES)} – ${clockAt(to / RANGE_MINUTES)}`, policies: byLevel[level]() }
}
