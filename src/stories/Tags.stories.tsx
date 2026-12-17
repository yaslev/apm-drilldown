import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { FilterBar } from '../components/FilterBar'
import { ServiceIcon } from '../components/ServiceIcon'
import { Count, HealthTag, MethodTag, QueryChip, Tag, type Tone } from '../components/tags'

const meta: Meta = { title: 'Tags' }
export default meta
type Story = StoryObj

const tones: Tone[] = ['grey', 'red', 'orange', 'yellow', 'green', 'purple', 'blue']
/** Chip: 20px, 2px 8px padding, 6px corners, regular weight. */
export const Tags: StoryObj<{ text: string }> = { args: { text: 'Status' }, render: ({ text }) => <div className="row">{tones.map(t => <Tag key={t} tone={t}>{text}</Tag>)}</div> }
export const Health: Story = { render: () => <div className="row">{(['Critical', 'Warning', 'Healthy', 'Unavailable'] as const).map(h => <HealthTag key={h} value={h} />)}</div> }
/** Badge: 20px, 0 6px padding, 4px corners. Used for counts next to a title. */
export const Counts: Story = { render: () => <div className="row"><Count>6</Count><Count>4,665</Count><Count>13.30K</Count></div> }
export const Methods: Story = { render: () => <div className="row"><MethodTag method="Post" path="grpc.hipstershop" /><MethodTag method="Get" path="grpc.hipstershop.CartService" /><MethodTag method="Get" /></div> }
export const QueryChips: Story = {
  render: function Render() {
    const [on, setOn] = useState(true)
    return <div className="row">{on && <QueryChip draggable parts={[{ text: 'Pod', kind: 'key' }, { text: '=', kind: 'op' }, { text: 'blueptints-sink-api', kind: 'value' }]} onRemove={() => setOn(false)} />}<QueryChip parts={[{ text: 'Cluster', kind: 'label' }]} onRemove={() => {}} /><QueryChip parts={[{ text: '{{Aggregation}}', kind: 'function' }, { text: '{{Key}}', kind: 'field' }]} /></div>
  },
}
export const FilteredBy: Story = { render: () => <FilterBar /> }
export const ServiceIcons: Story = { render: () => <div className="row"><ServiceIcon runtime="java" size={22} /><ServiceIcon runtime="python" size={22} /><ServiceIcon runtime="postgres" size={22} /></div> }
