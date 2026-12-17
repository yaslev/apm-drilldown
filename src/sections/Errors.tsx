import { useState } from 'react'
import { Legend, TimeChart, useLegend, type Series } from '../components/charts'
import { SearchInput, Select, Title } from '../components/controls'
import { DataTable, MetricTile, type Column } from '../components/data'
import { useDrawer } from '../components/Drawer'
import { Card, Grid, Panel, Toolbar } from '../components/layout'
import { errorTypeTab } from '../drawers/ErrorType'
import { Count, MethodTag, Tag } from '../components/tags'
import { DEPLOY, HEALTH_STRIP, TIME, ticks } from '../data/shared'

const series: Series[] = [
  { name: '500: internal server error', color: 'var(--c-red-800)', values: [30, 20, 18, 26, 22, 20, 32, 34, 98, 58, 52, 64, 42, 40, 52, 53, 50, 44, 46, 24] },
  { name: '13: internal', color: 'var(--c-red-400)', values: [82, 78, 74, 70, 68, 60, 50, 50, 53, 54, 57, 58, 52, 48, 40, 37, 45, 46, 48, 64] },
  { name: '5: not_found', color: 'var(--c-red-300)', values: [54, 56, 58, 60, 58, 52, 42, 42, 46, 46, 48, 50, 46, 40, 34, 30, 36, 38, 40, 58] },
  { name: '14: unavailable', color: 'var(--c-red-500)', values: [26, 24, 27, 30, 28, 33, 35, 38, 44, 40, 37, 35, 33, 36, 30, 26, 28, 33, 30, 36] },
  { name: '404: not found', color: 'var(--c-orange-400)', values: [14, 42, 48, 50, 48, 44, 26, 30, 30, 8, 2, 4, 1, 12, 20, 16, 12, 18, 20, 46] },
  { name: '4: deadline_exceeded', color: 'var(--c-yellow-400)', values: [10, 46, 54, 54, 52, 40, 36, 38, 34, 12, 3, 2, 6, 10, 14, 16, 16, 20, 22, 48] },
]
type Row = { type: string; first: string; last: string; rate: string }
const rows: Row[] = [
  ['404: Not Found', '12/01/2024 03:00', '07/09/2024 13:33', '80%'], ['500: Internal Server Error', '18/04/2024 14:23', '14/06/2024 06:06', '25%'],
  ['5: Not found', '09/08/2024 08:57', '29/04/2024 17:17', '20%'], ['4: DEADLINE_EXCEEDED', '22/02/2024 21:31', '04/03/2024 02:34', '15%'],
  ['13: INTERNAL', '15/05/2024 11:04', '16/08/2024 23:59', '10%'], ['14: UNAVAILABLE', '27/09/2024 17:48', '22/07/2024 18:44', '10%'],
].map(([type, first, last, rate]) => ({ type, first, last, rate }))
const columns: Column<Row>[] = [
  { key: 'type', header: 'Error types', width: 170, render: r => <strong>{r.type}</strong> },
  { key: 'tx', header: 'Transactions', width: 290, render: () => <div className="wrap"><MethodTag method="Post" path="grpc.hipstershop" /><MethodTag method="Get" path="grpc.hipstershop" /><MethodTag method="Get" path="grpc.hipstershop.C…" /><Tag tone="blue">+5</Tag></div> },
  { key: 'first', header: 'First appearance', width: 130, render: r => r.first },
  { key: 'last', header: 'Last appearance', width: 130, render: r => r.last },
  { key: 'n', header: 'Occurrences', align: 'right', width: 100, render: () => <strong>200</strong> },
  { key: 'rate', header: <Title info>Error rate</Title>, align: 'right', width: 100, render: r => r.rate },
]
export function Errors() {
  const [q, setQ] = useState('')
  const legend = useLegend(series)
  const { openTab } = useDrawer()
  return (
    <>
      <Panel><Title>Overview</Title><Grid min={200}><MetricTile name="Error types" value="6" /><MetricTile name="Total errors" value="4,665" /><MetricTile name="Error rate" value="92%" /></Grid></Panel>
      <Panel>
        <Card header={<><Title>Errors</Title><Select label="Errors shown as" value="Rate" options={['Rate']} /><Select label="Errors included" value="All" options={['All']} /><span>of 1</span></>}>
          <div className="chart-with-side">
            <TimeChart label="Error rate by type" series={legend.visible} xTicks={TIME} yTicks={ticks({ '0%': 0, '25%': 25, '50%': 50, '75%': 75, '100%': 100 })} yMax={100} deployAt={DEPLOY} health={HEALTH_STRIP} format={v => `${v}%`} height={210} />
            <Legend title="Error types" vertical items={series} {...legend} />
          </div>
        </Card>
      </Panel>
      <Card flush>
        <Toolbar><Title>Total</Title><Count>6</Count><SearchInput value={q} onChange={setQ} placeholder="Search errors by status code" width={340} /></Toolbar>
        <DataTable label="Errors" columns={columns} rows={rows.filter(r => r.type.toLowerCase().includes(q.trim().toLowerCase()))} rowKey={r => r.type} maxHeight={330} minWidth={860} empty="No errors match your search"
          onRowClick={r => openTab(errorTypeTab(r.type))} rowLabel={r => `Open error type ${r.type}`} />
      </Card>
    </>
  )
}
