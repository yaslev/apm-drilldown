import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Cpu, Download, Hash, Maximize, Percent, Plus, Search, Thermometer, Timer } from 'lucide-react'
import { Button, IconButton, SearchInput, SegmentedControl, Select, Switch, Title } from '../components/controls'

const meta: Meta = { title: 'Controls' }
export default meta
type Story = StoryObj

/** 32px, 6px corners. Primary is green; outline sits on the headline surface; link is text only. */
export const Buttons: Story = {
  render: () => (
    <div className="stack">
      <div className="row"><Button variant="primary" icon={Search}>Search</Button><Button variant="outline" icon={Download}>Download</Button><Button variant="link" icon={Plus}>Add filter</Button></div>
      <div className="row"><Button variant="primary" disabled>Disabled</Button><Button variant="outline" disabled>Disabled</Button><Button variant="link" disabled>Disabled</Button></div>
    </div>
  ),
}
/** 24px square, 4px corners. Grey by default; accent is green. */
export const IconButtons: Story = { render: () => <div className="row"><IconButton icon={Maximize} label="Expand" /><IconButton icon={Maximize} label="Expand" tone="accent" /><IconButton icon={Maximize} label="Expand" disabled /></div> }
/** Chip in chart headers, bordered field in toolbars. Menu items are 32px. */
export const Selects: Story = {
  render: function Render() {
    const [a, setA] = useState('Throughput'), [b, setB] = useState('All')
    return <div className="row"><Select label="Metric" value={a} options={['Throughput', 'Errors only']} onChange={setA} /><Select variant="field" label="Status" value={b} options={['All', 'Breached', 'Critical', 'Warning', 'OK']} onChange={setB} /></div>
  },
}
export const SearchField: Story = { name: 'Search', render: function Render() { const [q, setQ] = useState(''); return <SearchInput value={q} onChange={setQ} placeholder="Search for services" width={280} /> } }
/** 30×18 track, 14px knob. */
export const Switches: Story = { render: function Render() { const [on, setOn] = useState(true); return <div className="row"><Switch label="Context map" checked={on} onChange={setOn} /><Switch label="Disabled" checked disabled onChange={() => {}} /></div> } }
/** Selected button: card surface, 1px border, primary text. */
export const Segmented: Story = {
  render: function Render() {
    const [u, setU] = useState<'Cores' | 'Time'>('Cores'), [v, setV] = useState<'%' | '#'>('%')
    return <div className="row"><SegmentedControl label="Unit" value={u} onChange={setU} segments={[{ value: 'Cores', icon: Cpu }, { value: 'Time', icon: Timer }]} /><SegmentedControl label="Values shown as" iconOnly value={v} onChange={setV} segments={[{ value: '%', icon: Percent }, { value: '#', icon: Hash }]} /></div>
  },
}
export const Titles: StoryObj<{ text: string }> = { args: { text: 'Health' }, render: ({ text }) => <div className="row"><Title>{text}</Title><Title icon={Thermometer}>{text}</Title><Title info>{text}</Title></div> }
