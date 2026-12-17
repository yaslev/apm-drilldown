import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, X } from 'lucide-react'
import { IconButton, Title } from './controls'

export const Panel = ({ children }: { children: ReactNode }) => <div className="panel">{children}</div>
/** Equal columns that wrap below `min`. `pairs` keeps it to two per row. */
export const Grid = ({ min, pairs, children }: { min: number; pairs?: boolean; children: ReactNode }) => (
  <div className="grid" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(${pairs ? `max(${min}px, 50% - 6px)` : `${min}px`}, 100%), 1fr))` }}>{children}</div>
)

export function Card({ header, actions, flush, children }: { header?: ReactNode; actions?: ReactNode; flush?: boolean; children: ReactNode }) {
  return (
    <div className={`card${flush ? ' is-flush' : ''}`}>
      {(header || actions) && <div className="card-header"><div className="row">{header}</div>{actions && <div className="row">{actions}</div>}</div>}
      {flush ? children : children != null && <div className="card-body">{children}</div>}
    </div>
  )
}

export const Toolbar = ({ children, end }: { children: ReactNode; end?: ReactNode }) => (
  <div className="toolbar"><div className="row grow">{children}</div>{end && <div className="row">{end}</div>}</div>
)

export type SectionControls = { open: boolean; first: boolean; last: boolean; onToggle: () => void; onMove: (by: -1 | 1) => void; onRemove: () => void }
type SectionProps = { id: string; title: string; info?: boolean; removable?: boolean; controls: SectionControls; children: ReactNode }
/** Page section: collapses, moves up and down, and can be removed. */
export function Section({ id, title, info, removable = true, controls: c, children }: SectionProps) {
  const Chevron = c.open ? ChevronDown : ChevronRight
  return (
    <section id={id} className="section" aria-labelledby={`${id}-title`}>
      <header className="section-header">
        <h2 id={`${id}-title`}>
          <button type="button" aria-expanded={c.open} onClick={c.onToggle}><Chevron size={16} aria-hidden /><Title info={info}>{title}</Title></button>
        </h2>
        <div className="row">
          <IconButton icon={ArrowUp} label={`Move ${title} up`} disabled={c.first} onClick={() => c.onMove(-1)} />
          <IconButton icon={ArrowDown} label={`Move ${title} down`} disabled={c.last} onClick={() => c.onMove(1)} />
          {removable && <IconButton icon={X} label={`Remove ${title}`} onClick={c.onRemove} />}
        </div>
      </header>
      {c.open && <div className="section-body">{children}</div>}
    </section>
  )
}

export function SideNav({ items, active, onSelect }: { items: { id: string; title: string }[]; active: string; onSelect: (id: string) => void }) {
  return (
    <nav className="side-nav" aria-label="Page sections">
      {items.map(i => <button type="button" key={i.id} aria-current={i.id === active ? 'true' : undefined} onClick={() => onSelect(i.id)}>{i.title}</button>)}
    </nav>
  )
}

export const Skeleton = ({ width = '100%', height = 16 }: { width?: number | string; height?: number }) => <span className="skeleton" style={{ width, height }} />
