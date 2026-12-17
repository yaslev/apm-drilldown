import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { ContextMap, type MapNode } from '../components/ContextMap'
import { FlameGraph, type Frame } from '../components/FlameGraph'
import { SearchInput } from '../components/controls'
import { Card } from '../components/layout'
import { frames } from '../data/profile'

const meta: Meta = { title: 'Dependencies & profiling' }
export default meta
type Story = StoryObj

const stats = ['233 Requests', '10% Errors', '300s']
const nodes: MapNode[] = [
  { id: 'root', name: 'Blueptints-sink', runtime: 'java', health: 'Critical', level: 0 },
  { id: 'a', name: 'throughputAnalyzer', runtime: 'python', health: 'Warning', level: 1, stats, from: 'root' },
  { id: 'b', name: 'capacityTester', runtime: 'python', health: 'Unavailable', level: 1, stats, from: 'root' },
  { id: 'c', name: 'identity-service', runtime: 'python', health: 'Healthy', level: 2, stats, from: 'a' },
]
export const ContextMapStory: Story = { name: 'Context map', render: () => <Card flush><div style={{ display: 'grid', height: 380 }}><ContextMap nodes={nodes} highlight="a" /></div></Card> }
/** Click a frame to zoom in; search fades frames that don't match. */
export const FlameGraphStory: Story = {
  name: 'Flame graph',
  render: function Render() { const [q, setQ] = useState(''), [f, setF] = useState<Frame | null>(null); return <Card><SearchInput value={q} onChange={setQ} placeholder="Search" width={240} /><FlameGraph frames={frames} query={q} focus={f} onFocus={setF} /></Card> },
}
