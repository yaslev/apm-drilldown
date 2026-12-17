import { TimeChart, type Series } from '../components/charts'
import { Title } from '../components/controls'
import { Card, Grid, Panel } from '../components/layout'
import { DEPLOY, shift, ticks } from '../data/shared'

const times = ['12:44:00', '12:48:00', '12:52:00', '12:56:00'].map((label, i) => ({ label, at: .12 + i * .25 }))
const y = ticks({ '50': 50, '100': 100, '150': 150 })
const faint = ['blue-400', 'cyan-400', 'blue-600', 'purple-400', 'magenta-300', 'magenta-200', 'magenta-500', 'magenta-700']
const family = (top: number[], gap: number): Series[] => [
  ...faint.map((c, i) => ({ name: `Instance ${i + 2}`, color: `var(--c-${c})`, values: shift(top, -(i + 1) * gap), faint: true })),
  { name: 'Lowest', color: 'var(--c-magenta-700)', values: shift(top, -9 * gap) },
  { name: 'Highest', color: 'var(--c-blue-500)', values: top },
]
const heap = family([110, 107, 104, 124, 101, 104, 114, 124, 128, 133], 5)
const limits: Series[] = [152, 145, 139, 134].map((v, i) => ({ name: `Limit ${i + 1}`, color: i === 2 ? 'var(--c-orange-600)' : 'var(--c-red-300)', values: Array(10).fill(v), dashed: true, faint: i !== 2 }))
const gc = family([150, 146, 142, 138, 121, 118, 138, 121, 125, 128], 5.5)
const cpu = family([125, 122, 120, 137, 118, 120, 129, 137, 141, 145], 5.5)

export const RuntimeSection = () => (
  <Panel>
    <Grid min={250}>
      {([['Memory heap usage', [...limits, ...heap]], ['Garbage collection duration', gc], ['CPU Utilization', cpu]] as const).map(([name, series]) => (
        <Card key={name} header={<Title info>{name}</Title>}><TimeChart label={name} series={[...series]} xTicks={times} yTicks={y} yMin={50} yMax={155} deployAt={DEPLOY} height={260} /></Card>
      ))}
    </Grid>
  </Panel>
)
