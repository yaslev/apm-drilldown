import { useState } from 'react'
import { ArrowDown, ArrowUp, MoreVertical, Pin, RotateCcw, Thermometer } from 'lucide-react'
import { ContextMap, type MapNode } from '../components/ContextMap'
import { Button, IconButton, SearchInput, Switch, Title } from '../components/controls'
import { DataTable, Pagination, type Column } from '../components/data'
import { useDrawer } from '../components/Drawer'
import { Card, Toolbar } from '../components/layout'
import { dependencyTab } from '../drawers/Dependency'
import { ServiceIcon, type Runtime } from '../components/ServiceIcon'
import { Count, HealthTag, Tag } from '../components/tags'
import type { Health } from '../data/types'

type Row = { name: string; runtime: Runtime; relation: 'Current' | 'Upstream' | 'Downstream'; health: Health; type: string; requests: string }
const C = 'Critical', W = 'Warning', H = 'Healthy', U = 'Unavailable', up = 'Upstream', down = 'Downstream'
const rows = ([
  ['Blueptints-sink', 'java', 'Current', C, 'Service', '3000.000.000'], ['powerSimulator', 'python', up, C, 'Non instrumented', '300.000.000'],
  ['postgres', 'postgres', up, C, 'Instrumented'], ['stressTester', 'python', up, C, 'Database'], ['loadBalancer', 'python', up, C, 'Service'], ['mysql', 'postgres', up, W, 'Messaging Bus'],
  ['performanceEvaluator', 'python', down, W, 'Instrumented'], ['capacityTester', 'python', down, U, 'Service'], ['responseTimeCh…', 'python', down, U, 'Messaging Bus'],
  ['trafficSimulator', 'python', down, H, 'Instrumented'], ['cassandra', 'postgres', down, H, 'Service'], ['bandwidthTester', 'python', down, H, 'Messaging Bus'],
  ['loadProfiler', 'python', down, H, 'Non instrumented'], ['postgres', 'postgres', down, H, 'Service'],
] as const).map(([name, runtime, relation, health, type, requests = '1.345.34354']): Row => ({ name, runtime, relation, health, type, requests }))
const accent: Record<Health, string | undefined> = { Critical: 'var(--status-critical)', Warning: 'var(--status-warning)', Healthy: 'var(--status-ok)', Unavailable: undefined }
const stats = ['233 Requests', '10% Errors', '300s']
const nodes: MapNode[] = [
  { id: 'root', name: 'Blueptints-sink', runtime: 'java', health: C, level: 0 },
  ...([['throughputAnalyzer', W], ['performanceEvaluator', W], ['capacityTester', U], ['scopes-service', U], ['eng-svc-dataprime-', H]] as const).map(([name, health]): MapNode => ({ id: name, name, health, runtime: 'python', level: 1, stats, from: 'root' })),
  ...['redis:redis.default.sv', 'identity-service', 'eng-svc-dataprime-'].map((name): MapNode => ({ id: `2-${name}`, name, health: U, runtime: 'python', level: 2, stats, from: 'throughputAnalyzer' })),
]
const RelIcon = { Current: Pin, Upstream: ArrowUp, Downstream: ArrowDown }
const opens = new Set(['trafficSimulator', 'cassandra'])
const columns = (open: (name: string) => void): Column<Row>[] => [
  { key: 'menu', header: <span className="sr-only">Actions</span>, width: 40, render: r => <IconButton icon={MoreVertical} label={`${r.name} actions`} size={14} /> },
  { key: 'name', header: 'Entity', width: 180, render: r => opens.has(r.name)
    ? <button type="button" className="title link-cell" onClick={() => open(r.name)}><ServiceIcon runtime={r.runtime} />{r.name}</button>
    : <span className="title"><ServiceIcon runtime={r.runtime} />{r.name}</span> },
  { key: 'rel', header: 'Relation', width: 120, render: r => { const I = RelIcon[r.relation]; return <span className="title is-regular"><I size={14} aria-hidden />{r.relation}</span> } },
  { key: 'health', header: <Title icon={Thermometer} info>Health</Title>, width: 110, render: r => <HealthTag value={r.health} /> },
  { key: 'type', header: 'Type', width: 130, render: r => <Tag>{r.type}</Tag> },
  { key: 'req', header: 'Requests', align: 'right', width: 110, render: r => <strong>{r.requests}</strong> },
]
export function Dependencies() {
  const [q, setQ] = useState(''), [map, setMap] = useState(true)
  const { open } = useDrawer()
  const shown = rows.filter(r => Object.values(r).join(' ').toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <Card flush>
      <Toolbar end={<><Button variant="link" icon={RotateCcw} onClick={() => { setQ(''); setMap(true) }}>Back to default</Button><Switch label="Context map" checked={map} onChange={setMap} /></>}>
        <Title>Services</Title><span className="row"><Count>{shown.length}</Count> / 25</span><SearchInput value={q} onChange={setQ} placeholder="Search" width={280} />
      </Toolbar>
      <div className={`split${map ? '' : ' is-single'}`}>
        <div>
          <DataTable label="Services" columns={columns(name => open(dependencyTab(name)))} rows={shown} rowKey={(r, i) => r.name + i} accent={r => accent[r.health]} maxHeight={500} minWidth={690} empty="No services match your search" />
          <Pagination text="1-1 of 1" page={1} pages={1} onPage={() => {}} />
        </div>
        {map && <ContextMap nodes={nodes} highlight="throughputAnalyzer" />}
      </div>
    </Card>
  )
}
