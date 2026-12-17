import type { Meta, StoryObj } from '@storybook/react-vite'
import { HealthStrip } from '../components/HealthStrip'
import { HEALTH_STRIP, describeSpan } from '../data/shared'

/** The health bar shown under every 15-minute chart: thermometer, grey track, warning and critical stretches. Hover shows the system's health at that moment. The same component is the Policy row of the Health timeline. */
const meta: Meta<typeof HealthStrip> = {
  title: 'Charts/Health strip', component: HealthStrip,
  decorators: [S => <div style={{ maxWidth: 560, padding: '32px 16px 16px 40px' }}><S /></div>],
  args: { spans: HEALTH_STRIP, describe: describeSpan },
}
export default meta
type Story = StoryObj<typeof HealthStrip>

export const UnderAChart: Story = {}
export const AllHealthy: Story = { args: { spans: [] } }
