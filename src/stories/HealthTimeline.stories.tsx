import type { Meta, StoryObj } from '@storybook/react-vite'
import { HealthTimeline } from '../components/HealthTimeline'
import { DEPLOY, ROLLBACK, HEALTH_STRIP, RANGE_DATE, RANGE_MINUTES, clockAt } from '../data/shared'

const meta: Meta = { title: 'Health' }
export default meta
type Story = StoryObj

const red = 'var(--status-critical)', amber = 'var(--status-warning)'
/** One row per health check, with a dot where it broke. Hover the policy row or a dot. */
export const Timeline: Story = {
  render: () => (
    <HealthTimeline times={Array.from({ length: RANGE_MINUTES }, (_, i) => `07:${String(i).padStart(2, '0')}`)} deployAt={DEPLOY} rollbackAt={ROLLBACK} date={RANGE_DATE} timeAt={clockAt}
      policy={HEALTH_STRIP}
      checks={[{ name: 'CPU', value: '92%', color: red }, { name: 'Memory', value: '71%', color: amber }]}
      rows={[{ name: 'Error rate', threshold: '> 5%', value: '8.5 %', events: [{ at: 4.7 / RANGE_MINUTES, level: 'Warning' }, { at: 5.2 / RANGE_MINUTES, level: 'Critical' }] }, { name: 'CPU', threshold: '> 90%', value: '92%', events: [{ at: 5.8 / RANGE_MINUTES, level: 'Critical' }] }, { name: 'Memory', threshold: '> 90%', events: [] }]} />
  ),
}
