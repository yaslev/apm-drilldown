import { useEffect, useRef } from 'react'
import { Rows2, X } from 'lucide-react'
import { Button, IconButton, Switch, Title } from './controls'

type Item = { id: string; title: string; locked?: boolean }
type Props = { items: Item[]; hidden: Set<string>; onToggle: (id: string) => void; onClose: () => void }
/** Dialog that shows or hides page sections. Locked sections always stay on. */
export function ManageSections({ items, hidden, onToggle, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close() }, [])
  return (
    <dialog ref={ref} className="dialog" aria-labelledby="manage-title" onCancel={e => { e.preventDefault(); onClose() }} onClick={e => e.target === ref.current && onClose()}>
      <div className="dialog-inner">
        <header><h2 id="manage-title"><Title icon={Rows2}>Manage sections</Title></h2><IconButton icon={X} label="Close" onClick={onClose} /></header>
        <p>Show or hide sections in your dashboard. Health and Service Performance cannot be hidden.</p>
        <div className="dialog-list">
          {items.map(i => <Switch key={i.id} label={i.title} checked={!hidden.has(i.id)} disabled={i.locked} onChange={() => onToggle(i.id)} />)}
        </div>
        <footer><Button variant="primary" onClick={onClose}>Done</Button></footer>
      </div>
    </dialog>
  )
}
