import { useState } from 'react'
import { Filter, Pencil, RotateCcw } from 'lucide-react'
import { IconButton, Title } from './controls'
import { QueryChip } from './tags'

const PAGE = [['Pod', 'orders-api'], ['Tags.account', 'prod-eu'], ['Subsystem', 'Production']]
/** The "Filtered by" row above a group of charts or a log list. `initial`: its filters (the page's by default). */
export function FilterBar({ initial = PAGE }: { initial?: string[][] }) {
  const [filters, setFilters] = useState(initial)
  return (
    <div className="query-row">
      <Title icon={Filter}>Filtered by</Title>
      {filters.map(([k, v]) => <QueryChip key={k} draggable parts={[{ text: k, kind: 'key' }, { text: '=', kind: 'op' }, { text: v, kind: 'value' }]} onRemove={() => setFilters(f => f.filter(x => x[0] !== k))} />)}
      {filters.length < initial.length
        ? <IconButton icon={RotateCcw} label="Restore filters" tone="accent" size={14} onClick={() => setFilters(initial)} />
        : <IconButton icon={Pencil} label="Edit filters" tone="accent" size={14} />}
    </div>
  )
}
