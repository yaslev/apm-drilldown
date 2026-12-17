import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { Button } from '../components/controls'
import { useDrawer } from '../components/Drawer'
import type { HealthSpan } from '../components/HealthStrip'
import { HealthTimeline, type PolicyCheck, type TimelineEvent, type TimelineRow } from '../components/HealthTimeline'
import { errorsTab } from '../drawers/ErrorsBreakdown'
import { LatencyPolicy } from '../drawers/LatencyPolicy'
import { podsCpuTab } from '../drawers/Pods'
import { DEPLOY, ROLLBACK, INCIDENTS, RANGE_DATE, RANGE_MINUTES, clockAt, incidentFocus } from '../data/shared'
import { errorRate } from '../data/service'
import { rateIn } from '../data/errors'

const red = 'var(--status-critical)', amber = 'var(--status-warning)', green = 'var(--status-ok)'
// Same range and incidents as every chart: one column per minute, 07:00–07:14.
const times = Array.from({ length: RANGE_MINUTES }, (_, i) => `07:${String(i).padStart(2, '0')}`)
const policy: HealthSpan[] = INCIDENTS.flatMap((inc, i) => {
  const prev = i ? INCIDENTS[i - 1].to : 0
  return [{ from: prev / RANGE_MINUTES, to: inc.from / RANGE_MINUTES, level: 'Healthy' as const }, { from: inc.from / RANGE_MINUTES, to: inc.to / RANGE_MINUTES, level: inc.level }]
}).concat({ from: INCIDENTS.at(-1)!.to / RANGE_MINUTES, to: 1, level: 'Healthy' })
/** Events at a minute (07:05:30 = 5.5) inside the warning and critical windows. */
const ev = (...e: [number, TimelineEvent['level'], string?][]) => e.map(([minute, level, value]) => ({ at: minute / RANGE_MINUTES, level, value }))
/** An Error rate point's value is the error rate of its minute (07:05 and 07:06 are both 10.2%, the same as the critical window it opens). */
const rateAt = (minute: number) => `${rateIn({ from: Math.floor(minute) / RANGE_MINUTES, to: (Math.floor(minute) + 1) / RANGE_MINUTES })}%`
const checks: PolicyCheck[] = [
  ['Avg. latency', '900ms', red], ['CPU', '90%', red], ['Apdex', '0.3', red], ['Errors', '70%', amber], ['Memory', '71%', amber], ['Log errors', '2%', green], ['JVM', '68%', green], ['Incidents', '0', green],
  ['OOM kills', '3', green], ['Instance availability', '83%', green], ['Pod restarts', '2', green], ['Failed TCP connections', '4', green], ['Network connectivity', '2 upstreams unavailable', green], ['Network RTT', '212ms', green], ['DNS latency (P95)', '148ms', green], ['DNS server errors', '5', green],
].map(([name, value, color]) => ({ name, value, color }))
const main: TimelineRow[] = [
  { name: 'Error rate', threshold: '> 5%', warn: '> 2%', events: ev([4.7, 'Warning', rateAt(4.7)], [5.05, 'Critical', rateAt(5.05)], [6.4, 'Critical', rateAt(6.4)]), value: `${errorRate}%` },
  { name: 'CPU', threshold: '> 90%', warn: '> 75%', events: ev([5.8, 'Critical', '92%']), value: '92%' },
  { name: 'Memory', threshold: '> 90%', events: [] },
  { name: 'Incidents', threshold: 'No active P1/P2', events: ev([4.5, 'Warning', '1 open P2'], [5.15, 'Critical', '2 open P1']), value: '5' },
  { name: 'SLO', threshold: '≥ breached', events: ev([5.4, 'Critical'], [6.6, 'Critical']), chips: ['5 breached', '2 critical', '5 warning', '2 ok'], rule: '1 or more SLOs in violation' },
]
// The Make file cuts these descriptions off, so they stay cut off here.
const more: TimelineRow[] = [
  // P95 Latency shows only after See more.
  { name: 'P95 Latency', threshold: '> 5s', warn: '> 1s', events: ev([4.4, 'Warning', '4.3s'], [5.6, 'Critical', '9.6s']), value: '9.6s' },
  ...[
  ['Apdex', '≥ 0.7'], ['Logs', '> 5%'], ['JVM', '> 20%'], ['OOM (Out of Memory)', 'the number of P…'], ['Instance availability', 'the percentag…'], ['Pods restarts', 'the number of …'], ['Network TCP connections', 'the number of …'],
  ['Network connectivity', 'the number of …'], ['Network round-trip time (RTT)', 'the RTT is an…'], ['DNS Latency', 'the 95th perce…'], ['DNS server errors', 'the number of …'],
].map(([name, threshold]) => ({ name, threshold, events: [] as TimelineRow['events'] })),
]

export function HealthSection() {
  const [all, setAll] = useState(false)
  const { open } = useDrawer()
  // Every dot opens a drawer. P95 Latency, Error rate and CPU as in the Make file; SLO and Incidents open the errors breakdown at their incident.
  const picks: Record<string, (e: TimelineEvent) => void> = {
    'P95 Latency': () => open({ id: 'latency', title: 'P95 latency above 5s', body: <LatencyPolicy /> }),
    // Opens the breakdown at the minute of the dot, as the red Throughput bars do.
    'Error rate': e => open(errorsTab(incidentFocus(e.at))),
    CPU: () => open(podsCpuTab()),
    SLO: e => open(errorsTab(incidentFocus(e.at))),
    Incidents: e => open(errorsTab(incidentFocus(e.at))),
  }
  // Incidents and SLO are always the last rows, also when See more is open.
  const rows = (all ? [...main.slice(0, -2), ...more, ...main.slice(-2)] : main).map(r => ({ ...r, onPick: picks[r.name] }))
  return (
    <>
      <HealthTimeline times={times} policy={policy} checks={checks} rows={rows} deployAt={DEPLOY} rollbackAt={ROLLBACK} date={RANGE_DATE} timeAt={clockAt} />
      <div className="row is-between"><Button variant="link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'See less' : 'See more'}</Button><Button variant="link" icon={Pencil}>Edit policies</Button></div>
    </>
  )
}
