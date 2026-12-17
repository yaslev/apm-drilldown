import { Legend, TimeChart, useLegend, type Series } from '../components/charts'
import { Title } from '../components/controls'
import { Card, Grid } from '../components/layout'
import { DEPLOY, TIME, curve, ticks, HEALTH_STRIP } from '../data/shared'

/* JVM runtime of the service's pods on the same 07:00–07:15 story as the rest of the page: after the
   07:04:12 deploy, heap climbs to its limit, GC pauses get long and CPU spikes, then they recover by 07:08.
   One line per pod (four of the running pods listed under Infrastructure), with a legend and real units, like the other chart cards. */
const PODS = [
  { name: 'blueptints-sink-api-jc2b3e4f5g-6ym8n', color: 'var(--c-blue-500)' },
  { name: 'blueptints-sink-api-kd8e9f0g1h-2zp4m', color: 'var(--c-cyan-400)' },
  { name: 'blueptints-sink-worker-if9a2c1b4d-3xkz7', color: 'var(--c-purple-400)' },
  { name: 'blueptints-sink-worker-la7b8c9d0e-1wq5l', color: 'var(--c-magenta-500)' },
]
const perPod = (base: number, peak: number, spread: number, digits = 0): Series[] =>
  PODS.map((p, i) => ({ ...p, values: curve({ base: base - i * spread, peak: peak - i * spread * 1.5, seed: i + 3, digits }) }))

const CHARTS = [
  {
    name: 'Memory heap usage', info: 'Used JVM heap per pod. The dashed line is the 512 MB heap limit.',
    series: [...perPod(260, 500, 18), { name: 'Heap limit', color: 'var(--status-critical)', values: Array(16).fill(512), dashed: true, faint: true }],
    y: ticks({ '0': 0, '128 MB': 128, '256 MB': 256, '384 MB': 384, '512 MB': 512, '640 MB': 640 }), max: 640, format: (v: number) => `${v} MB`,
  },
  {
    name: 'Garbage collection duration', info: 'Time per pod spent in GC pauses, per minute.',
    series: perPod(40, 310, 6), y: ticks({ '0': 0, '100 ms': 100, '200 ms': 200, '300 ms': 300, '400 ms': 400 }), max: 400, format: (v: number) => `${v} ms`,
  },
  {
    name: 'CPU utilization', info: 'CPU used per pod, as a share of its CPU limit.',
    series: perPod(34, 92, 4), y: ticks({ '0%': 0, '25%': 25, '50%': 50, '75%': 75, '100%': 100 }), max: 100, format: (v: number) => `${v}%`,
  },
]

function RuntimeChart({ c }: { c: typeof CHARTS[number] }) {
  const legend = useLegend(c.series)
  return (
    <Card header={<span title={c.info}><Title info>{c.name}</Title></span>}>
      <TimeChart label={c.name} series={legend.visible} xTicks={TIME} health={HEALTH_STRIP} yTicks={c.y} yMax={c.max} deployAt={DEPLOY} format={c.format} />
      <Legend items={c.series.filter(s => !s.faint)} {...legend} onAll={undefined} />
    </Card>
  )
}

export const RuntimeSection = () => (
  <Grid min={320}>
    {CHARTS.map(c => <RuntimeChart key={c.name} c={c} />)}
  </Grid>
)
