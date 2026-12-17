import type { HealthLevel } from '../components/HealthStrip'
import { INCIDENTS, RANGE_MINUTES, clockAt } from './shared'
import { rateIn } from './errors'

/* The health of the whole service at any moment of the range, as the health strip's hover shows it.
   Same numbers as the Health timeline's points and the drawers they open. */
export type PolicyState = { name: string; value: string; level: HealthLevel }
export type HealthMoment = { time: string; level: HealthLevel; stretch: string; policies: PolicyState[] }

const rate = (minute: number) => `${rateIn({ from: Math.floor(minute) / RANGE_MINUTES, to: (Math.floor(minute) + 1) / RANGE_MINUTES })}%`
const byLevel: Record<HealthLevel, (minute: number) => PolicyState[]> = {
  Healthy: m => [
    { name: 'Error rate', value: rate(m), level: 'Healthy' }, { name: 'P95 latency', value: m >= 7 && m < 8 ? '310ms' : '45ms', level: 'Healthy' },
    { name: 'CPU', value: '41%', level: 'Healthy' }, { name: 'Memory', value: '62%', level: 'Healthy' }, { name: 'Incidents', value: 'None open', level: 'Healthy' },
  ],
  Warning: m => [
    { name: 'Error rate', value: rate(m), level: 'Warning' }, { name: 'P95 latency', value: '4.3s', level: 'Warning' },
    { name: 'Incidents', value: '1 open P2', level: 'Warning' }, { name: 'CPU', value: '68%', level: 'Healthy' }, { name: 'Memory', value: '71%', level: 'Healthy' },
  ],
  Critical: m => [
    { name: 'Error rate', value: rate(m), level: 'Critical' }, { name: 'CPU', value: '92%', level: 'Critical' },
    { name: 'P95 latency', value: '9.6s', level: 'Critical' }, { name: 'Incidents', value: '2 open P1', level: 'Critical' }, { name: 'Memory', value: '85%', level: 'Warning' },
  ],
}

/** The service's health at a 0–1 position: its level, the stretch it belongs to and every policy's value. */
export function healthAt(at: number): HealthMoment {
  const m = at * RANGE_MINUTES
  const inc = INCIDENTS.find(i => m >= i.from && m < i.to)
  const level: HealthLevel = inc?.level ?? 'Healthy'
  const before = [...INCIDENTS].reverse().find(i => i.to <= m), after = INCIDENTS.find(i => i.from > m)
  const from = inc ? inc.from : before ? before.to : 0, to = inc ? inc.to : after ? after.from : RANGE_MINUTES
  return { time: clockAt(at), level, stretch: `${clockAt(from / RANGE_MINUTES)} – ${clockAt(to / RANGE_MINUTES)}`, policies: byLevel[level](m) }
}
