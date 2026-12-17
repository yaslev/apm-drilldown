import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { Button } from '../components/controls'
import { useDrawer } from '../components/Drawer'
import { HealthTimeline, type PolicyCheck, type TimelineEvent, type TimelineRow } from '../components/HealthTimeline'
import { errorsTab } from '../drawers/ErrorsBreakdown'
import { LatencyPolicy } from '../drawers/LatencyPolicy'
import { podsCpuTab } from '../drawers/Pods'

const red = 'var(--status-critical)', amber = 'var(--status-warning)', green = 'var(--status-ok)'
const START = 7 * 60 + 10, MINUTES = 13
const times = Array.from({ length: MINUTES }, (_, i) => `07:${10 + i}`)
const timeAt = (at: number) => {
  const s = Math.round((START + at * MINUTES) * 60)
  return [s / 3600, (s / 60) % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':')
}
const policy = [[0, .06, amber], [.06, .375, red], [.375, .5, green], [.5, .565, amber], [.565, .875, red], [.875, 1, green]].map(([from, to, color]) => ({ from, to, color }) as { from: number; to: number; color: string })
const ev = (...e: [number, TimelineEvent['level']][]) => e.map(([at, level]) => ({ at, level }))
const checks: PolicyCheck[] = [
  ['Avg. latency', '900ms', red], ['CPU', '90%', red], ['Apdex', '0.3', red], ['Errors', '70%', amber], ['Memory', '71%', amber], ['Log errors', '2%', green], ['JVM', '68%', green], ['Incidents', '0', green],
  ['OOM kills', '3', green], ['Instance availability', '83%', green], ['Pod restarts', '2', green], ['Failed TCP connections', '4', green], ['Network connectivity', '2 upstreams unavailable', green], ['Network RTT', '212ms', green], ['DNS latency (P95)', '148ms', green], ['DNS server errors', '5', green],
].map(([name, value, color]) => ({ name, value, color }))
const main: TimelineRow[] = [
  { name: 'SLO', threshold: '≥ breached', events: ev([.155, 'Critical'], [.345, 'Critical']), chips: ['5 breached', '2 critical', '5 warning', '2 ok'], rule: '1 or more SLOs in violation' },
  { name: 'Incidents', threshold: 'No active P1/P2', events: ev([.155, 'Warning'], [.53, 'Warning']), value: '5' },
  { name: 'P95 Latency', threshold: '> 450 µs', events: ev([.595, 'Critical']), value: '450µs' },
  { name: 'Error rate', threshold: '> 5%', events: ev([.095, 'Critical'], [.28, 'Critical'], [.345, 'Warning'], [.845, 'Critical']), value: '8.5 %' },
  { name: 'CPU', threshold: '> 90%', events: ev([.155, 'Critical']), value: '92%' },
  { name: 'Memory', threshold: '> 90%', events: [] },
]
// The Make file cuts these descriptions off, so they stay cut off here.
const more: TimelineRow[] = [
  ['Apdex', '≥ 0.7'], ['Logs', '> 5%'], ['JVM', '> 20%'], ['OOM (Out of Memory)', 'the number of P…'], ['Instance availability', 'the percentag…'], ['Pods restarts', 'the number of …'], ['Network TCP connections', 'the number of …'],
  ['Network connectivity', 'the number of …'], ['Network round-trip time (RTT)', 'the RTT is an…'], ['DNS Latency', 'the 95th perce…'], ['DNS server errors', 'the number of …'],
].map(([name, threshold]) => ({ name, threshold, events: [] }))

export function HealthSection() {
  const [all, setAll] = useState(false)
  const { open } = useDrawer()
  // As in the Make file: P95 Latency, Error rate and CPU dots open a drawer.
  const picks: Record<string, () => void> = {
    'P95 Latency': () => open({ id: 'latency', title: 'Average latency above 450µs', body: <LatencyPolicy /> }),
    'Error rate': () => open(errorsTab()),
    CPU: () => open(podsCpuTab()),
  }
  const rows = (all ? [...main, ...more] : main).map(r => ({ ...r, onPick: picks[r.name] }))
  return (
    <>
      <HealthTimeline times={times} policy={policy} checks={checks} rows={rows} deployAt={0.06} date="Nov 25, 2025" timeAt={timeAt} />
      <div className="row is-between"><Button variant="link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'See less' : 'See more'}</Button><Button variant="link" icon={Pencil}>Edit policies</Button></div>
    </>
  )
}
