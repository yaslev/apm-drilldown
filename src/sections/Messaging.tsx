import { Maximize2 } from 'lucide-react'
import { Button, Title } from '../components/controls'
import { DataTable, type Column } from '../components/data'
import { Card, Grid, Skeleton, Toolbar } from '../components/layout'

type Row = string[]
const rows: Row[] = [
  ['events-consumer', 'order.processing', '1,245 msg/s', '45ms', '0.02%', '124'], ['notification-service', 'email.queue', '856 msg/s', '32ms', '0.01%', '45'],
  ['analytics-pipeline', 'events.stream', '3,421 msg/s', '18ms', '0.05%', '567'], ['payment-processor', 'transaction.queue', '432 msg/s', '67ms', '0.03%', '23'], ['user-activity', 'tracking.events', '2,134 msg/s', '25ms', '0.01%', '189'],
]
const columns: Column<Row>[] = ['Group', 'Queue name', 'Throughput', 'Avg latency', 'Error rate', 'Queue depth'].map((header, i) => ({ key: header, header, align: i > 1 ? 'right' : undefined, render: r => r[i] }))
export const Messaging = () => (
  <>
    <Grid min={300}>{[1, 2].map(i => <Card key={i}><div className="stack" role="status" aria-label="Loading chart"><Skeleton width={128} height={24} /><Skeleton height={96} /><Skeleton /><Skeleton width="75%" /></div></Card>)}</Grid>
    <Card flush><Toolbar><Title>Messaging queues</Title></Toolbar><DataTable label="Messaging queues" columns={columns} rows={rows} rowKey={r => r[0]} minWidth={680} /><div className="card-footer"><Button variant="link" icon={Maximize2}>Expand</Button></div></Card>
  </>
)
