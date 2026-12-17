import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { ChevronLeft, ChevronRight, Clock, Link2, Maximize2, Minimize2, X } from 'lucide-react'
import { IconButton } from './controls'

export type DrawerTab = { id: string; title: string; body: ReactNode }
type DrawerApi = {
  /** Opens the drawer with this one tab, or swaps the current tab for it when `replace` is set. */
  open: (tab: DrawerTab, opts?: { replace?: boolean }) => void
  /** Adds a tab next to the open ones (or brings it forward if it is already open). */
  openTab: (tab: DrawerTab) => void
  close: () => void
}
const DrawerContext = createContext<DrawerApi | null>(null)

export function useDrawer() {
  const api = useContext(DrawerContext)
  if (!api) throw new Error('useDrawer needs a DrawerProvider')
  return api
}

/** Side drawer from the right, as in the live Coralogix resource drawer: 75% of the page, tabs in a grey top bar, link, expand and close on the right. */
export function DrawerProvider({ children }: { children: ReactNode }) {
  const [tabs, setTabs] = useState<DrawerTab[]>([])
  const [active, setActive] = useState<string | null>(null)
  const [wide, setWide] = useState(false)
  const [copied, setCopied] = useState(false)
  const opener = useRef<HTMLElement | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  const size = useDrawerWidth()

  const remember = () => { if (!tabs.length) opener.current = document.activeElement as HTMLElement }
  const open = useCallback<DrawerApi['open']>((tab, opts) => {
    remember()
    setTabs(t => opts?.replace && t.length ? t.map(x => x.id === active ? tab : x) : [tab])
    setActive(tab.id)
  }, [active, tabs.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const openTab = useCallback<DrawerApi['openTab']>(tab => {
    remember()
    setTabs(t => t.some(x => x.id === tab.id) ? t : [...t, tab])
    setActive(tab.id)
  }, [tabs.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const close = useCallback(() => {
    setTabs([]); setActive(null); setWide(false); size.reset()
    opener.current?.focus()
  }, [])
  const closeTab = (id: string) => {
    const rest = tabs.filter(t => t.id !== id)
    if (!rest.length) return close()
    setTabs(rest)
    if (active === id) setActive(rest.at(-1)!.id)
  }

  const isOpen = tabs.length > 0
  useEffect(() => {
    if (!isOpen) return
    panel.current?.focus()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && !e.defaultPrevented && close()
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [isOpen, close])
  useEffect(() => { panel.current?.querySelector('.drawer-content')?.scrollTo(0, 0) }, [active])

  const api = useMemo(() => ({ open, openTab, close }), [open, openTab, close])
  const current = tabs.find(t => t.id === active)
  return (
    <DrawerContext.Provider value={api}>
      {children}
      {isOpen && (
        <div ref={panel} className={`drawer${wide ? ' is-wide' : ''}${size.dragging ? ' is-resizing' : ''}`} style={!wide && size.width ? { width: size.width } : undefined} role="dialog" aria-label={current?.title} tabIndex={-1}>
          {!wide && size.handle('drawer', panel)}
          <div className="drawer-bar">
            <div className="drawer-tabs" role="tablist">
              {tabs.map(t => (
                <div key={t.id} className="drawer-tab" aria-current={t.id === active ? 'true' : undefined}>
                  <button type="button" role="tab" aria-selected={t.id === active} title={t.title} onClick={() => setActive(t.id)}>{t.title}</button>
                  {tabs.length > 1 && <IconButton icon={X} label={`Close ${t.title}`} size={14} onClick={() => closeTab(t.id)} />}
                </div>
              ))}
            </div>
            <div className="row">
              <IconButton icon={Link2} label={copied ? 'Link copied' : 'Copy link'} onClick={() => { navigator.clipboard?.writeText(location.href); setCopied(true); setTimeout(() => setCopied(false), 1500) }} />
              <IconButton icon={wide ? Minimize2 : Maximize2} label={wide ? 'Collapse drawer' : 'Expand drawer'} onClick={() => setWide(!wide)} />
              <IconButton icon={X} label="Close drawer" onClick={close} />
            </div>
          </div>
          <div className="drawer-content" key={current?.id}>{current?.body}</div>
        </div>
      )}
    </DrawerContext.Provider>
  )
}

const MIN_WIDTH = 480
/** Width of a drawer that the user can drag from its left edge. Null = the CSS width (75% / 90% / 60%). */
export function useDrawerWidth() {
  const [width, setWidth] = useState<number | null>(null)
  const [dragging, setDragging] = useState(false)
  const clamp = (w: number) => Math.round(Math.min(window.innerWidth, Math.max(MIN_WIDTH, w)))
  const handle = (label: string, frame: RefObject<HTMLElement | null>) => (
    <div
      className="drawer-resize" role="separator" aria-orientation="vertical" aria-label={`Resize ${label}`} tabIndex={0}
      aria-valuemin={MIN_WIDTH} aria-valuemax={window.innerWidth} aria-valuenow={Math.round(width ?? frame.current?.offsetWidth ?? 0)}
      title="Drag to resize. Double-click to reset."
      onPointerDown={e => {
        if (e.button !== 0) return
        e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setDragging(true)
      }}
      onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) setWidth(clamp(window.innerWidth - e.clientX)) }}
      onPointerUp={e => { e.currentTarget.releasePointerCapture(e.pointerId); setDragging(false) }}
      onDoubleClick={() => setWidth(null)}
      onKeyDown={e => {
        const by = e.key === 'ArrowLeft' ? 16 : e.key === 'ArrowRight' ? -16 : 0
        if (by) { e.preventDefault(); setWidth(clamp((width ?? frame.current?.offsetWidth ?? 0) + by)) }
      }}
    />
  )
  return { width, dragging, handle, reset: () => setWidth(null) }
}

/** Title row of a drawer: title, chips after it, time range on the right, optional second line. */
/** `range`: the time the drawer covers, e.g. a snapshot window ("Dec 17, 2026 07:05:00 – 07:07:00"); the page's range otherwise. */
export function DrawerHeader({ icon, title, chips, end, range, children }: { icon?: ReactNode; title: ReactNode; chips?: ReactNode; end?: ReactNode; range?: string; children?: ReactNode }) {
  return (
    <div className="drawer-header">
      <div className="row is-between">
        <div className="row drawer-title">{icon}<h2>{title}</h2>{chips}</div>
        <div className="row">{end}<TimeRange label={range} /></div>
      </div>
      {children}
    </div>
  )
}

export const TimeRange = ({ label = 'Last 15 minutes' }: { label?: string }) => (
  <div className="time-range"><IconButton icon={ChevronLeft} label="Earlier" /><span className="time-range-label"><Clock size={14} aria-hidden />{label}</span><IconButton icon={ChevronRight} label="Later" /></div>
)

/** A label and its value, as in the drawer header's second line ("Count 204"). */
export const Stat = ({ name, children }: { name: string; children: ReactNode }) => <span className="stat"><span>{name}</span>{children}</span>
