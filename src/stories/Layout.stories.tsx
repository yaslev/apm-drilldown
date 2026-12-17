import { ArrowLeftRight, CircleAlert, LayoutGrid, Thermometer } from 'lucide-react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { MoreVertical, Server } from 'lucide-react'
import { Button, IconButton, SearchInput, Select, Title } from '../components/controls'
import { ManageSections } from '../components/ManageSections'
import { Card, Grid, Panel, Section, SideNav, Skeleton, Toolbar } from '../components/layout'
import { Count } from '../components/tags'

const meta: Meta = { title: 'Layout' }
export default meta
type Story = StoryObj

/** Collapsible page section: 6px corners, 48px header, 14px title. */
export const PageSection: StoryObj<{ title: string }> = {
  args: { title: 'Errors' },
  render: function Render({ title }) {
    const [open, setOpen] = useState(true)
    return <Section id="demo" title={title} info controls={{ open, first: true, last: false, onToggle: () => setOpen(!open), onMove: () => {}, onRemove: () => {} }}><p>Section content</p></Section>
  },
}
/** Inner panel: page surface, 16px padding, 8px corners. */
export const InnerPanel: Story = { render: () => <Panel><Title>Overview</Title><p>Panel content</p></Panel> }
/** Card with a 32px header bar on the darker headline surface. */
export const Cards: Story = {
  render: () => (
    <Grid min={260}>
      <Card header={<Title icon={Server}>Running pods</Title>} actions={<IconButton icon={MoreVertical} label="Actions" />}><Skeleton height={120} /></Card>
      <Card header={<><Title>Latency by</Title><Select label="Latency by" value="Service" options={['Service']} /></>}><Skeleton height={120} /></Card>
      <Card><p>Card without a header</p></Card>
    </Grid>
  ),
}
export const TableToolbar: Story = {
  render: function Render() { const [q, setQ] = useState(''); return <Card flush><Toolbar end={<Button variant="link">Manage columns</Button>}><Title>Services</Title><Count>14</Count><SearchInput value={q} onChange={setQ} placeholder="Search" width={240} /></Toolbar><p className="empty">Table goes here</p></Card> },
}
const items = ([['Health', Thermometer], ['Service Overview', LayoutGrid], ['Errors', CircleAlert], ['Infrastructure', Server], ['Transactions', ArrowLeftRight]] as const).map(([title, icon]) => ({ id: title, title, icon }))
/** As in the Coralogix resource drawer: 16px icon and its own 1px left line on every row; the active row's line is dark. */
export const SideNavigation: Story = { render: function Render() { const [a, setA] = useState('Health'); return <SideNav items={items} active={a} onSelect={setA} /> } }
export const Loading: Story = { render: () => <Card><div className="stack"><Skeleton width={128} height={24} /><Skeleton height={96} /><Skeleton /><Skeleton width="75%" /></div></Card> }
export const ManageSectionsDialog: Story = {
  name: 'Dialog: manage sections',
  render: function Render() {
    const [open, setOpen] = useState(true), [hidden, setHidden] = useState(new Set(['External Calls']))
    const flip = (id: string) => setHidden(h => { const n = new Set(h); if (!n.delete(id)) n.add(id); return n })
    return <>{!open && <Button onClick={() => setOpen(true)}>Open dialog</Button>}{open && <ManageSections items={['Service Overview', 'Health', 'Errors', 'External Calls'].map((t, i) => ({ id: t, title: t, locked: i < 2 }))} hidden={hidden} onToggle={flip} onClose={() => setOpen(false)} />}</>
  },
}
