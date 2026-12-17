import { ArrowLeftRight, CircleAlert, Cpu, Database, Flame, Globe, LayoutGrid, Logs as LogsIcon, Network, Server, Target, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode, type RefObject } from 'react'
import { ChevronLeft, ChevronRight, Clock, Link2, Maximize2, Minimize2, Moon, Plus, RefreshCw, RotateCcw, Rows2, Settings, Sun, Thermometer, X } from 'lucide-react'
import { Button, IconButton, Select, Title } from './components/controls'
import { DrawerProvider, useDrawerWidth } from './components/Drawer'
import { ManageSections } from './components/ManageSections'
import { Section, SideNav } from './components/layout'
import { ServiceIcon } from './components/ServiceIcon'
import { HealthTag } from './components/tags'
import { ServicesPage } from './pages/Services'
import { Dependencies } from './sections/Dependencies'
import { Errors } from './sections/Errors'
import { Databases, ExternalCalls } from './sections/ExternalCalls'
import { HealthSection } from './sections/HealthSection'
import { Infrastructure } from './sections/Infrastructure'
import { Logs } from './sections/Logs'
import { Overview } from './sections/Overview'
import { Profiling } from './sections/Profiling'
import { RuntimeSection } from './sections/Runtime'
import { Slo } from './sections/Slo'
import { Transactions } from './sections/Transactions'

type Def = { id: string; icon: LucideIcon; title: string; Body: ComponentType; info?: boolean; removable?: boolean; pinned?: boolean }
const all: Def[] = [
  // Health is always first and can't be moved.
  { id: 'health', icon: Thermometer, title: 'Health', Body: HealthSection, info: true, removable: false }, { id: 'overview', icon: LayoutGrid, title: 'Service Overview', Body: Overview, removable: false },
  { id: 'errors', icon: CircleAlert, title: 'Errors', Body: Errors, info: true }, { id: 'infrastructure', icon: Server, title: 'Infrastructure', Body: Infrastructure }, { id: 'transactions', icon: ArrowLeftRight, title: 'Transactions', Body: Transactions, info: true },
  { id: 'dependencies', icon: Network, title: 'Dependencies', Body: Dependencies }, { id: 'external', icon: Globe, title: 'External Calls', Body: ExternalCalls }, { id: 'databases', icon: Database, title: 'Databases', Body: Databases },
  { id: 'runtime', icon: Cpu, title: 'Runtime', Body: RuntimeSection }, 
  { id: 'logs', icon: LogsIcon, title: 'Logs', Body: Logs }, { id: 'slo', icon: Target, title: 'SLO', Body: Slo }, { id: 'profiling', icon: Flame, title: 'Profiling', Body: Profiling },
]
const startHidden = () => new Set(['external', 'databases'])
const startClosed = () => new Set(['databases'])
const flip = (id: string) => (s: Set<string>) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n }

/** The services list is always the page. A section hash (#overview…) opens the drilldown as a drawer over it. */
const onList = () => ['', '#', '#services'].includes(location.hash)
export function App() {
  const [list, setList] = useState(onList)
  useEffect(() => { const sync = () => setList(onList()); window.addEventListener('hashchange', sync); return () => window.removeEventListener('hashchange', sync) }, [])
  const opener = useRef<HTMLElement | null>(null)
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme ?? 'dark')
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('apm-theme', theme) }, [theme])
  const themeButton = <IconButton icon={theme === 'dark' ? Sun : Moon} label={theme === 'dark' ? 'Light mode' : 'Dark mode'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
  const timeRange = <div className="time-range"><IconButton icon={ChevronLeft} label="Earlier" /><span className="time-range-label"><Clock size={14} aria-hidden />Last 15 minutes</span><IconButton icon={ChevronRight} label="Later" /></div>
  // One DrawerProvider for the whole app: drawers opened from inside the drilldown slide in as a second drawer on top of it.
  return (
    <DrawerProvider>
      <header className="page-header has-tabs">
        <div><h1>APM</h1><div className="page-tabs" role="tablist"><span role="tab" aria-selected="true">Services</span><IconButton icon={Plus} label="Add tab" size={14} /></div></div>
        <div className="row"><Button variant="ghost" icon={Settings}>Settings</Button><IconButton icon={RefreshCw} label="Refresh" />{themeButton}{timeRange}</div>
      </header>
      <ServicesPage onOpen={() => { opener.current = document.activeElement as HTMLElement; location.hash = '#overview' }} />
      {!list && <ServiceDrawer timeRange={timeRange} onClose={() => { history.pushState(null, '', '#services'); setList(true); opener.current?.focus() }} />}
    </DrawerProvider>
  )
}

/** The drilldown in the same frame as the live Coralogix resource drawer: 90% wide, tab bar, link / expand / close. */
function ServiceDrawer({ timeRange, onClose }: { timeRange: ReactNode; onClose: () => void }) {
  const [wide, setWide] = useState(false), [copied, setCopied] = useState(false)
  const frame = useRef<HTMLDivElement>(null), scroller = useRef<HTMLDivElement>(null)
  const size = useDrawerWidth()
  useEffect(() => {
    frame.current?.focus()
    // A drawer opened from inside the drilldown sits on top and takes Escape first.
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('.drawer') && !document.querySelector('dialog[open]') && onClose()
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [onClose])
  return (
    <div ref={frame} className={`service-drawer${wide ? ' is-wide' : ''}${size.dragging ? ' is-resizing' : ''}`} style={!wide && size.width ? { width: size.width } : undefined} role="dialog" aria-label="orders-api" tabIndex={-1}>
      {!wide && size.handle('service drawer', frame)}
      {/* One service only, so no tab bar: link, expand and close sit at the end of the header. */}
      <div ref={scroller} className="drawer-content"><Drilldown timeRange={timeRange} scroller={scroller} actions={<>
        <span className="divider" />
        <IconButton icon={Link2} label={copied ? 'Link copied' : 'Copy link'} onClick={() => { navigator.clipboard?.writeText(location.href); setCopied(true); setTimeout(() => setCopied(false), 1500) }} />
        <IconButton icon={wide ? Minimize2 : Maximize2} label={wide ? 'Collapse drawer' : 'Expand drawer'} onClick={() => setWide(!wide)} />
        <IconButton icon={X} label="Close service" onClick={onClose} />
      </>} /></div>
    </div>
  )
}

/** Where orders-api runs. prod-eu is the one this page shows (the Tags.account filter below). */
const ENVIRONMENTS = ['prod-eu', 'prod-us', 'prod-apac', 'staging-eu', 'staging-us', 'qa', 'dev', 'perf', 'canary', 'sandbox'] as const
function Drilldown({ timeRange, scroller, actions }: { timeRange: ReactNode; scroller: RefObject<HTMLDivElement | null>; actions?: ReactNode }) {
  const [env, setEnv] = useState<(typeof ENVIRONMENTS)[number]>('prod-eu')
  const [order, setOrder] = useState(all)
  const [hidden, setHidden] = useState(startHidden)
  const [closed, setClosed] = useState(startClosed)
  const [managing, setManaging] = useState(false)
  const sections = useMemo(() => order.filter(s => !hidden.has(s.id)), [order, hidden])
  const [active, setActive] = useState('health')

  // The drawer scrolls, not the window: track the active section against the drawer's own scroll.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const track = () => {
      const top = el.getBoundingClientRect().top
      const atEnd = el.clientHeight + el.scrollTop >= el.scrollHeight - 4
      const passed = sections.filter(s => (document.getElementById(s.id)?.getBoundingClientRect().top ?? 1e9) - top < 160)
      setActive((atEnd && el.scrollTop > 0 ? sections.at(-1) : passed.at(-1) ?? sections[0])?.id ?? '')
    }
    track()
    el.addEventListener('scroll', track, { passive: true })
    return () => el.removeEventListener('scroll', track)
  }, [sections, closed, scroller])

  /** Swaps with the next visible section, so hidden ones never swallow a click. */
  const move = (i: number, by: number) => setOrder(o => { const n = [...o], a = n.indexOf(sections[i]), b = n.indexOf(sections[i + by]); [n[a], n[b]] = [n[b], n[a]]; return n })
  return (
    <>
      <header className="page-header">
        <div>
          <div className="row"><ServiceIcon runtime="java" size={22} /><h1>orders-api</h1><span className="divider" /><Title icon={Thermometer}>Health:</Title><HealthTag value="Critical" /><span className="divider" /><Select label="Environments" value={env} display={`Environments (1/${ENVIRONMENTS.length})`} options={ENVIRONMENTS} onChange={setEnv} /></div>
        </div>
        <div className="row">
          <IconButton icon={Rows2} label="Manage sections" onClick={() => setManaging(true)} />
          <IconButton icon={RotateCcw} label="Reset page layout" onClick={() => { setOrder(all); setHidden(startHidden()); setClosed(startClosed()) }} />
          <IconButton icon={RefreshCw} label="Refresh" />
          {timeRange}
          {actions}
        </div>
      </header>
      <div className="page">
        <SideNav items={sections} active={active} onSelect={id => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })} />
        <main>
          {sections.map(({ id, title, Body, info, removable, pinned }, i) => (
            <Section key={id} id={id} title={title} info={info} removable={removable} pinned={pinned} controls={{ open: !closed.has(id), first: i === 0 || !!sections[i - 1].pinned, last: i === sections.length - 1, onToggle: () => setClosed(flip(id)), onMove: by => move(i, by), onRemove: () => setHidden(flip(id)) }}><Body /></Section>
          ))}
        </main>
      </div>
      {managing && <ManageSections items={order.map(s => ({ id: s.id, title: s.title, locked: s.removable === false }))} hidden={hidden} onToggle={id => setHidden(flip(id))} onClose={() => setManaging(false)} />}
    </>
  )
}
