import type { ReactNode } from 'react'
import { GripVertical, X } from 'lucide-react'
import type { Health } from '../data/types'

export type Tone = 'red' | 'orange' | 'yellow' | 'green' | 'purple' | 'blue' | 'grey'
export function Tag({ tone = 'grey', solid, children }: { tone?: Tone; solid?: boolean; children: ReactNode }) {
  return <span className={`tag tag-${tone}${solid ? ' is-solid' : ''}`}>{children}</span>
}

const healthTone: Record<Health, Tone> = { Critical: 'red', Warning: 'orange', Healthy: 'green', Unavailable: 'grey' }
export const HealthTag = ({ value }: { value: Health }) => <Tag tone={healthTone[value]}>{value}</Tag>

/** Number next to a title. */
export const Count = ({ children }: { children: ReactNode }) => <span className="count">{children}</span>

export const MethodTag = ({ method, path }: { method: 'Post' | 'Get'; path?: string }) => (
  <span className="method">
    <Tag tone={method === 'Post' ? 'purple' : 'green'}>{method}</Tag>
    {path && <span className="method-path" title={path}>{path}</span>}
  </span>
)

type Part = { text: string; kind?: 'key' | 'value' | 'function' | 'field' | 'label' | 'op' }
/** One removable piece of a query: filter, aggregation or group-by label. */
export function QueryChip({ parts, onRemove, draggable }: { parts: Part[]; onRemove?: () => void; draggable?: boolean }) {
  const name = parts.map(p => p.text).join(' ')
  return (
    <span className="query-chip">
      {draggable && <GripVertical size={14} className="grip" aria-hidden />}
      {parts.map((p, i) => <span key={i} className={p.kind && `syntax-${p.kind}`}>{p.text}</span>)}
      {onRemove && <button type="button" aria-label={`Remove ${name}`} onClick={onRemove}><X size={14} aria-hidden /></button>}
    </span>
  )
}
