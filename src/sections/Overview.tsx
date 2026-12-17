import { useState } from 'react'
import { MoreVertical, Server, Thermometer } from 'lucide-react'
import { Legend, TimeChart, useLegend, type Series } from '../components/charts'
import { IconButton, Select, Title } from '../components/controls'
import { MetricTile } from '../components/data'
import { useDrawer } from '../components/Drawer'
import { FilterBar } from '../components/FilterBar'
import { errorsTab } from '../drawers/ErrorsBreakdown'
import { Card, Grid, Panel } from '../components/layout'
import { Count } from '../components/tags'
import { DEPLOY, HEALTH_STRIP, TIME, ticks } from '../data/shared'

const checks = [
  ['Incidents', '5', '1 or more P1 P2'], ['SLO', '5 breached', '1 or more'], ['Apdex', '0.2', '< 0.7'], ['Avg. latency', '450µs', '> 400 µs'],
  ['Error rate', '8.5 %', '> 5 %'], ['CPU', '92%', '> 90%'], ['Memory', '85 %', '> 90%'], ['Logs error rate', '4.8%', '> 5%'],
]
const throughput: Series[] = [
  { name: 'Error', label: '1.5K Error', color: 'var(--status-critical)', values: [2.6, 2.6, .1, .1, .1, .1, 3.9, 4, 3.9, .1, .1, .1, .1, .1, .1, .1, .1, .1] },
  { name: 'Success', label: '197K Success', color: 'var(--c-cyan-500)', values: [1.3, .6, 1.7, 4.4, 3.1, 4.4, .4, .5, .6, 3.1, 4.4, 3.1, 4.4, 2.4, 4.4, 1, 2.4, 3.8] },
]
const base = [1.6, 2, 2.3, 2.3, 2.6, 3.2, 3.4, 3.2, 3.4, 3.3, 3.3, 3.8, 4.5, 4.4, 3.6, 3.6, 2.8]
const latency: Series[] = [
  { name: 'P99', color: 'var(--c-cyan-800)', values: base.map(v => v + .9) },
  { name: 'P95', color: 'var(--c-cyan-700)', values: base.map(v => v + .3) },
  { name: 'P75', color: 'var(--c-cyan-500)', values: base.map(v => v * .9) },
  { name: 'Avg', color: 'var(--c-cyan-400)', values: base.map(v => v * .65) },
]
const pods: Series[] = [{ name: 'Running pods', color: 'var(--c-green-600)', values: [21, 21, 21, 21, 21, 18, 12, 14, 17, 19.5, 21, 21, 21, 21, 21, 21] }]
// CPU and memory are read from the Make tooltip at 18 and 21 pods, and drawn in a line between them.
const podsTip = (i: number) => {
  const n = Math.round(pods[0].values[i]), down = 21 - n
  return <><span style={{ color: down ? 'var(--tag-red-text)' : 'var(--tag-green-text)' }}>{n}/21 pods running</span><span>CPU: {Math.round(46 + down * 16 / 3)}%</span><span style={{ color: down ? 'var(--tag-orange-text)' : undefined }}>Memory: {Math.round(63 + down * 10 / 3)}%</span></>
}
const apdex: Series[] = [{ name: 'Apdex', color: 'var(--c-cyan-700)', values: [.3, .34, .36, .37, .39, .46, .47, .44, .46, .45, .43, .48, .56, .52, .5, .49, .4] }]

export function Overview() {
  const [metric, setMetric] = useState<'Throughput' | 'Errors only'>('Throughput')
  const t = useLegend(throughput), l = useLegend(latency)
  const { open } = useDrawer()
  return (
    <>
      <Panel>
        <Title icon={Thermometer}>Health</Title>
        <Grid min={260}>{checks.map(([name, value, threshold]) => <MetricTile key={name} name={name} value={value} threshold={threshold} dot="var(--status-critical)" action={<IconButton icon={MoreVertical} label={`${name} actions`} size={14} />} />)}</Grid>
      </Panel>
      <Panel>
        <FilterBar />
        <Grid min={340} pairs>
          <Card header={<Select label="Metric" value={metric} options={['Throughput', 'Errors only']} onChange={setMetric} />}>
            <TimeChart label="Throughput over time" type="bar" series={t.visible.filter(s => metric === 'Throughput' || s.name === 'Error')} xTicks={TIME} yTicks={ticks({ '1k': 1, '2k': 2, '3k': 3, '4k': 4, '5k': 5 })} yMax={5} deployAt={DEPLOY} format={v => `${v}K`} onPick={i => throughput[0].values[i] > 1 && open(errorsTab())} />
            <Legend items={[...throughput].reverse()} {...t} onAll={undefined} />
          </Card>
          <Card header={<Title icon={Server}>Running pods</Title>}>
            <TimeChart label="Running pods over time" series={pods} xTicks={TIME} yTicks={ticks({ '0': 0, '25': 25 })} yMax={25} deployAt={DEPLOY} tip={podsTip} height={196} />
          </Card>
          <Card header={<><Title>Apdex by</Title><Select label="Apdex by" value="Service" options={['Service']} /><Count>0.67</Count></>}>
            <TimeChart label="Apdex over time" series={apdex} xTicks={TIME} yTicks={ticks({ '0': 0, '1': 1 })} yMax={1} deployAt={DEPLOY} health={HEALTH_STRIP} height={196} />
          </Card>
          <Card header={<><Title>Latency by</Title><Select label="Latency by" value="Service" options={['Service']} /></>}>
            <TimeChart label="Latency over time" series={l.visible} xTicks={TIME} yTicks={ticks({ '0ms': 0, '5ms': 5 })} yMax={6} deployAt={DEPLOY} health={HEALTH_STRIP} format={v => `${v.toFixed(1)}ms`} />
            <Legend items={latency} {...l} onAll={undefined} />
          </Card>
        </Grid>
      </Panel>
    </>
  )
}
