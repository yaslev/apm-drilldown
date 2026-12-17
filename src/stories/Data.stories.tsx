import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { MoreVertical } from 'lucide-react'
import { IconButton } from '../components/controls'
import { DataTable, MetricTile, Pagination, ProgressBar, type Column } from '../components/data'
import { Card, Grid } from '../components/layout'
import { HealthTag } from '../components/tags'
import type { Health } from '../data/types'

const meta: Meta = { title: 'Data' }
export default meta
type Story = StoryObj

type Row = { name: string; health: Health; requests: string }
const rows: Row[] = [{ name: 'Blueptints-sink', health: 'Critical', requests: '3,000' }, { name: 'powerSimulator', health: 'Warning', requests: '300' }, { name: 'cassandra', health: 'Healthy', requests: '1,345' }, { name: 'capacityTester', health: 'Unavailable', requests: '0' }]
const columns: Column<Row>[] = [{ key: 'name', header: 'Entity', render: r => <strong>{r.name}</strong> }, { key: 'h', header: 'Health', render: r => <HealthTag value={r.health} /> }, { key: 'r', header: 'Requests', align: 'right', render: r => r.requests }]
const accent = { Critical: 'var(--status-critical)', Warning: 'var(--status-warning)', Healthy: 'var(--status-ok)', Unavailable: undefined }
/** 32px header, 44px rows, 0 8px cell padding. */
export const Table: Story = { render: () => <Card flush><DataTable label="Services" columns={columns} rows={rows} rowKey={r => r.name} accent={r => accent[r.health]} /><Pagination text="1-4 of 4" page={1} pages={1} onPage={() => {}} /></Card> }
export const DenseTable: Story = { render: () => <Card flush><DataTable dense label="Services" columns={columns} rows={rows} rowKey={r => r.name} /></Card> }
export const EmptyTable: Story = { render: () => <Card flush><DataTable label="Services" columns={columns} rows={[]} rowKey={r => r.name} empty="No services match your search" /></Card> }
export const Paging: Story = { render: function Render() { const [p, setP] = useState(2); return <Pagination text={`Page ${p} of 3`} page={p} pages={3} onPage={setP} /> } }
/** 32px, 4px corners, 16px gap. With a dot it's a health check; without, a section total. */
export const MetricTiles: Story = {
  render: () => <Grid min={260}><MetricTile name="Error rate" value="8.5 %" threshold="> 5 %" dot="var(--status-critical)" action={<IconButton icon={MoreVertical} label="Actions" size={14} />} /><MetricTile name="Memory" value="85 %" threshold="> 90%" dot="var(--status-ok)" /><MetricTile name="Total errors" value="4,665" /></Grid>,
}
export const Progress: StoryObj<{ value: number }> = { args: { value: 57 }, render: ({ value }) => <ProgressBar value={value} label="Running pods" width={120} /> }
