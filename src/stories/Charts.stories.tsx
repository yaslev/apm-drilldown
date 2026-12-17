import type { Meta, StoryObj } from '@storybook/react-vite'
import { HorizontalBars, Legend, TimeChart, useLegend, type Series } from '../components/charts'
import { Title } from '../components/controls'
import { Card } from '../components/layout'
import { DEPLOY, ROLLBACK, HEALTH_STRIP, TIME, ticks } from '../data/shared'

const meta: Meta = { title: 'Charts', decorators: [S => <div style={{ maxWidth: 640 }}><S /></div>] }
export default meta
type Story = StoryObj

const base = [1.6, 2, 2.3, 2.3, 2.6, 3.2, 3.4, 3.2, 3.4, 3.3, 3.3, 3.8, 4.5, 4.4, 3.6, 3.6, 2.8]
const series: Series[] = [{ name: 'P95', color: 'var(--c-cyan-700)', values: base.map(v => v + .3) }, { name: 'Avg', color: 'var(--c-cyan-400)', values: base.map(v => v * .65) }]
const bars: Series[] = [{ name: 'Error', color: 'var(--c-pink-400)', values: [2.6, .1, .1, 3.9, 4, .1, .1, .1] }, { name: 'Success', color: 'var(--c-blue-400)', values: [1.3, 1.7, 4.4, .4, .5, 3.1, 4.4, 2.4] }]
const y = ticks({ '0ms': 0, '5ms': 5 })

export const Line: Story = { render: function Render() { const l = useLegend(series); return <Card header={<Title>Latency</Title>}><TimeChart label="Latency" series={l.visible} xTicks={TIME} yTicks={y} yMax={6} deployAt={DEPLOY} rollbackAt={ROLLBACK} health={HEALTH_STRIP} format={v => `${v.toFixed(1)}ms`} /><Legend items={series} {...l} onAll={undefined} /></Card> } }
export const Bar: Story = { render: () => <Card header={<Title>Throughput</Title>}><TimeChart label="Throughput" type="bar" series={bars} xTicks={TIME} yTicks={ticks({ '1k': 1, '3k': 3, '5k': 5 })} yMax={5} deployAt={DEPLOY} rollbackAt={ROLLBACK} /></Card> }
export const StackedArea: Story = { render: () => <Card header={<Title>Time consuming</Title>}><TimeChart label="Time consuming" type="area" stacked series={series} xTicks={TIME} yTicks={y} yMax={8} /></Card> }
/** Legend with "Select all"; click an item to hide its series. */
export const LegendWithSelectAll: Story = { render: function Render() { const l = useLegend(series); return <Legend vertical title="Name" items={series} {...l} /> } }
export const HorizontalBarList: Story = { render: () => <HorizontalBars rows={[{ name: 'GetProduct', value: 68.01, color: 'var(--c-cyan-800)' }, { name: 'Checkout', value: 11.99, color: 'var(--c-cyan-700)' }, { name: 'Cart', value: 4.97, color: 'var(--c-cyan-400)' }]} /> }
