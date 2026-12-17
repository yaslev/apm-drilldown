import type { Meta, StoryObj } from '@storybook/react-vite'
import { HealthTimeline } from '../components/HealthTimeline'

const meta: Meta = { title: 'Health' }
export default meta
type Story = StoryObj

const red = 'var(--status-critical)', amber = 'var(--status-warning)', green = 'var(--status-ok)'
/** One row per health check, with a dot where it broke. Hover the policy row or a dot. */
export const Timeline: Story = {
  render: () => (
    <HealthTimeline times={['07:10', '07:12', '07:14', '07:16', '07:18', '07:20']} deployAt={.2} date="Nov 25, 2025" timeAt={at => `07:${String(10 + Math.round(at * 10)).padStart(2, '0')}:00`}
      policy={[{ from: 0, to: .3, color: red }, { from: .3, to: .6, color: amber }, { from: .6, to: 1, color: green }]}
      checks={[{ name: 'CPU', value: '92%', color: red }, { name: 'Memory', value: '71%', color: amber }]}
      rows={[{ name: 'Error rate', threshold: '> 5%', value: '8.5 %', events: [{ at: .15, level: 'Critical' }, { at: .5, level: 'Warning' }] }, { name: 'CPU', threshold: '> 90%', value: '92%', events: [{ at: .25, level: 'Critical' }] }, { name: 'Memory', threshold: '> 90%', events: [] }]} />
  ),
}
