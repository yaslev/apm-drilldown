import type { KeyboardEvent, ReactNode } from 'react'
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton } from './controls'

export type Column<T> = { key: string; header: ReactNode; align?: 'right'; width?: number | string; render: (row: T, index: number) => ReactNode }
type TableProps<T> = { label: string; columns: Column<T>[]; rows: T[]; rowKey: (r: T, i: number) => string | number; maxHeight?: number; minWidth?: number; accent?: (r: T) => string | undefined; hideHeader?: boolean; dense?: boolean; empty?: string; onRowClick?: (r: T) => void; rowLabel?: (r: T) => string; /** Columns share the table's width instead of growing with their content; columns without a width take what is left. */ fit?: boolean }
/** Every table on the page. `accent` colours the row's left edge. */
/** `onRowClick` makes each row open something; rows then take focus and open with Enter. */
export function DataTable<T>({ label, columns, rows, rowKey, maxHeight, minWidth, accent, hideHeader, dense, empty = 'No results', onRowClick, rowLabel, fit }: TableProps<T>) {
  return (
    <div className="table-wrap" style={{ maxHeight }} tabIndex={0} role="region" aria-label={label}>
      <table className={[dense && 'is-dense', fit && 'is-fit'].filter(Boolean).join(' ') || undefined} style={{ minWidth }}>
        <colgroup>{columns.map(c => <col key={c.key} style={{ width: c.width }} />)}</colgroup>
        {!hideHeader && <thead><tr>{columns.map(c => <th key={c.key} scope="col" className={c.align}>{c.header}</th>)}</tr></thead>}
        <tbody>
          {rows.map((r, i) => (
            <tr key={rowKey(r, i)} {...(onRowClick && { className: 'is-clickable', tabIndex: 0, 'aria-label': rowLabel?.(r), onClick: () => onRowClick(r), onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' && e.target === e.currentTarget) onRowClick(r) } })}>
              {columns.map((c, ci) => <td key={c.key} className={c.align} style={ci === 0 && accent?.(r) ? { boxShadow: `inset 2px 0 ${accent(r)}` } : undefined}>{c.render(r, i)}</td>)}
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={columns.length} className="empty">{empty}</td></tr>}
        </tbody>
      </table>
    </div>
  )
}

type PaginationProps = { text: string; page: number; pages: number; onPage: (p: number) => void }
export function Pagination({ text, page, pages, onPage }: PaginationProps) {
  return (
    <div className="pagination">
      <span>{text}</span>
      <IconButton icon={ChevronFirst} label="First page" disabled={page <= 1} onClick={() => onPage(1)} />
      <IconButton icon={ChevronLeft} label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)} />
      <IconButton icon={ChevronRight} label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)} />
      <IconButton icon={ChevronLast} label="Last page" disabled={page >= pages} onClick={() => onPage(pages)} />
    </div>
  )
}

export function ProgressBar({ value, color = 'var(--border-interactive)', width = 60, label }: { value: number; color?: string; width?: number; label: string }) {
  return <span className="progress" style={{ width }} role="img" aria-label={`${label}: ${value}%`}><span style={{ width: `${value}%`, background: color }} /></span>
}

/** Name, value and threshold in one line. Used for health checks and for section totals. */
export function MetricTile({ name, value, threshold, dot, action }: { name: string; value: ReactNode; threshold?: string; dot?: string; action?: ReactNode }) {
  return (
    <div className={`metric-tile${dot ? '' : ' is-total'}`}>
      {dot && <span className="dot" style={{ background: dot }} />}
      <strong>{name}</strong><span className="count">{value}</span>
      {threshold && <span className="threshold" title={threshold}>{threshold}</span>}
      {action}
    </div>
  )
}
