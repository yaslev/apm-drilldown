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
import { DEPLOY, ROLLBACK, HEALTH_STRIP, TIME, curve, incidentFocus, ticks, secs } from '../data/shared'
import { errorBars, errorRate, successBars } from '../data/service'

const k = (v: number) => `${(v).toFixed(1)}K`
const throughput: Series[] = [
  { name: 'Error', label: `${k(errorBars.reduce((a, b) => a + b, 0))} Error`, color: 'var(--c-pink-400)', values: errorBars },
  { name: 'Success', label: `${Math.round(successBars.reduce((a, b) => a + b, 0))}K Success`, color: 'var(--c-blue-400)', values: successBars },
]
// Seconds. About 45ms at P95 while healthy; 9.6s at the peak, when cache reads fail and fall back to catalog-db.
const base = curve({ base: 0.04, peak: 8.57, seed: 2, noise: 0.05, digits: 3 })
const latency: Series[] = [
  { name: 'P99', color: 'var(--series-4)', values: base.map(v => +(v * 1.3).toFixed(3)) },
  { name: 'P95', color: 'var(--series-3)', values: base.map(v => +(v * 1.12).toFixed(3)) },
  { name: 'P75', color: 'var(--series-2)', values: base.map(v => +(v * .85).toFixed(3)) },
  { name: 'Avg', color: 'var(--series-1)', values: base.map(v => +(v * .65).toFixed(3)) },
]
// 21 pods; a third crash in the critical minutes and come back by 07:09.
const pods: Series[] = [{ name: 'Running pods', color: 'var(--c-green-600)', values: curve({ base: 21, peak: 13, seed: 4, noise: 0, digits: 0 }) }]
const podsTip = (i: number) => {
  const n = Math.round(pods[0].values[i]), down = 21 - n
  return <><span style={{ color: down ? 'var(--tag-red-text)' : 'var(--tag-green-text)' }}>{n}/21 pods running</span><span>CPU: {Math.round(46 + down * 16 / 3)}%</span><span style={{ color: down ? 'var(--tag-orange-text)' : undefined }}>Memory: {Math.round(63 + down * 10 / 3)}%</span></>
}
const apdex: Series[] = [{ name: 'Apdex', color: 'var(--series-3)', values: curve({ base: 0.93, peak: 0.28, seed: 5, noise: 0.03 }).map(v => Math.min(v, 1)) }]
const apdexAvg = (apdex[0].values.reduce((a, b) => a + b, 0) / apdex[0].values.length).toFixed(2)
const checks = [
  ['Incidents', '5', '1 or more P1 P2'], ['SLO', '5 breached', '1 or more'], ['P95 latency', '9.6s', '> 5s'],
  ['Error rate', `${errorRate}%`, '> 5%'], ['CPU', '92%', '> 90%'], ['Memory', '85%', '> 90%'],
]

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
            <TimeChart label="Throughput over time" type="bar" series={t.visible.filter(s => metric === 'Throughput' || s.name === 'Error')} xTicks={TIME} health={HEALTH_STRIP} yTicks={ticks({ '1k': 1, '2k': 2, '3k': 3, '4k': 4, '5k': 5 })} yMax={5} deployAt={DEPLOY} rollbackAt={ROLLBACK} format={v => `${v}K`} canPick={i => errorBars[i] > 0.2} onPick={i => open(errorsTab(incidentFocus((i + 0.5) / 15)))} />
            <Legend items={[...throughput].reverse()} {...t} onAll={undefined} />
          </Card>
          <Card header={<Title icon={Server}>Running pods</Title>}>
            <TimeChart label="Running pods over time" series={pods} xTicks={TIME} health={HEALTH_STRIP} yTicks={ticks({ '0': 0, '25': 25 })} yMax={25} deployAt={DEPLOY} rollbackAt={ROLLBACK} tip={podsTip} />
          </Card>
          <Card header={<><Title>Apdex by</Title><Select label="Apdex by" value="Service" options={['Service']} /><Count>{apdexAvg}</Count></>}>
            <TimeChart label="Apdex over time" series={apdex} xTicks={TIME} yTicks={ticks({ '0': 0, '1': 1 })} yMax={1} deployAt={DEPLOY} rollbackAt={ROLLBACK} health={HEALTH_STRIP} />
          </Card>
          <Card header={<><Title>Latency by</Title><Select label="Latency by" value="Service" options={['Service']} /></>}>
            <TimeChart label="Latency over time" series={l.visible} xTicks={TIME} yTicks={ticks({ '0': 0, '5s': 5, '10s': 10 })} yMax={12} format={secs} deployAt={DEPLOY} rollbackAt={ROLLBACK} health={HEALTH_STRIP} />
            <Legend items={latency} {...l} onAll={undefined} />
          </Card>
        </Grid>
      </Panel>
    </>
  )
}
