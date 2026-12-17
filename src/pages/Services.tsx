import { errorRate } from '../data/service'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Download, Settings2 } from 'lucide-react'
import { Legend, TimeChart, useLegend, type Series } from '../components/charts'
import { Button, SearchInput, Title } from '../components/controls'
import { DataTable, MetricTile, Pagination, type Column } from '../components/data'
import { Card, Grid, Section, Toolbar } from '../components/layout'
import { ServiceIcon, type Runtime } from '../components/ServiceIcon'
import { Count, HealthTag } from '../components/tags'
import { DEPLOY, ROLLBACK, TIME, ticks, HEALTH_STRIP } from '../data/shared'
import type { Health } from '../data/types'

/**
 * Services list, the page before the drilldown. Layout from the new Coralogix APM services page,
 * read from behind its blur: filters on the left, three summary charts, then the services table.
 * The chart and column titles there are placeholders, so these titles are guesses.
 */
export type Service = { name: string; runtime: Runtime; env: 'production' | 'staging'; health: Health; rps: number; latency: number; errors: number; trend: number[] }

// Demo services shown behind the blur on the live page, plus this prototype's own service first.
const names: [string, Runtime][] = [
  ['orders-api', 'java'], ['payments-api', 'java'], ['catalog-db', 'postgres'], ['product-search', 'python'], ['checkout-api', 'java'], ['stock-sync', 'python'],
  ['suggestions-svc', 'python'], ['notify-svc', 'python'], ['login-gateway', 'java'], ['basket-svc', 'java'], ['delivery-svc', 'python'], ['pricing-svc', 'java'],
  ['promo-svc', 'java'], ['mailer-svc', 'python'], ['storefront-web', 'java'], ['session-cache', 'redis'], ['events-consumer', 'java'], ['customer-profile', 'python'],
  ['purchase-history', 'python'], ['risk-check', 'java'], ['media-resizer', 'python'],
]
// One incident: orders-api (0) and the Redis it exhausted, session-cache (15), are Critical; the services that call
// orders-api, basket-svc (9) and purchase-history (18), are Warning. media-resizer is down for an unrelated reason.
const healthOf = (i: number): Health => [0, 15].includes(i) ? 'Critical' : [9, 18].includes(i) ? 'Warning' : i === 20 ? 'Unavailable' : 'Healthy'
export const services: Service[] = names.map(([name, runtime], i) => ({
  name, runtime, env: i % 4 === 3 && i !== 15 ? 'staging' : 'production', health: healthOf(i),
  // orders-api: 3,600 requests a minute, 10.2% errors (the critical window's rate), about 1s average latency over the range.
  rps: i ? +(12.4 + 7.3 * (i - 1)).toFixed(1) : 60, latency: i ? 48 + 23 * (i - 1) : 980,
  errors: i === 0 ? +errorRate : i === 15 ? 8.6 : [9, 18].includes(i) ? [3.4, 2.7][+(i === 18)] : +(((i - 1) * 0.37) % 0.9).toFixed(1),
  trend: Array.from({ length: 12 }, (_, k) => 5 + Math.sin((k + i) * 1.1) * 2 + Math.cos((k * i) / 3)),
}))

const ROW = 44, HEAD = 33
/** How many table rows fit in the element, measured as it resizes. */
function useRowsThatFit() {
  const ref = useRef<HTMLDivElement>(null)
  const [n, setN] = useState(10)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setN(Math.max(3, Math.floor((el.clientHeight - HEAD) / ROW))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, n] as const
}
const healthRank: Health[] = ['Critical', 'Warning', 'Healthy', 'Unavailable']
const healthColor: Record<Health, string> = { Critical: 'var(--status-critical)', Warning: 'var(--status-warning)', Healthy: 'var(--status-ok)', Unavailable: 'var(--c-grey-500)' }

function Sparkline({ values, color, label }: { values: number[]; color: string; label: string }) {
  const min = Math.min(...values), max = Math.max(...values)
  const d = values.map((v, i) => `${(i / (values.length - 1)) * 76 + 2},${18 - ((v - min) / (max - min || 1)) * 14}`).join(' ')
  return <svg className="sparkline" width="80" height="20" viewBox="0 0 80 20" role="img" aria-label={label}><polyline points={d} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" /></svg>
}

/** One hexagon per service, coloured by health. Guessed title: "Services health". */
function HealthMap({ rows, onPick }: { rows: Service[]; onPick: (s: Service) => void }) {
  const r = 9, w = r * Math.sqrt(3), perRow = 8
  const pts = (cx: number, cy: number) => Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 3 * k + Math.PI / 6; return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}` }).join(' ')
  const sorted = [...rows].sort((a, b) => ['Critical', 'Warning', 'Healthy', 'Unavailable'].indexOf(a.health) - ['Critical', 'Warning', 'Healthy', 'Unavailable'].indexOf(b.health))
  const lines = Math.ceil(sorted.length / perRow)
  return (
    <svg className="hex-map" width="100%" viewBox={`0 0 ${perRow * w + w / 2 + 2} ${lines * r * 1.5 + r + 2}`} role="group" aria-label="Services health map">
      {sorted.map((s, i) => {
        const row = Math.floor(i / perRow), col = i % perRow
        const cx = col * w + w / 2 + (row % 2 ? w / 2 : 0) + 1, cy = row * r * 1.5 + r + 1
        return <polygon key={s.name} points={pts(cx, cy)} fill={healthColor[s.health]} tabIndex={0} role="button" aria-label={`${s.name}: ${s.health}`} onClick={() => onPick(s)} onKeyDown={e => e.key === 'Enter' && onPick(s)}><title>{`${s.name} · ${s.health}`}</title></polygon>
      })}
    </svg>
  )
}

const errorBars: Series[] = [{ name: 'Errors', color: 'var(--error-1)', values: [2.1, 3.4, 2.6, 4.2, 1.8, 3.1, 3.6, 2.4, 2.9, 3.8, 2.2, 3.3, 4.5, 2.7, 3.2] }]
const avgOf = (l: Series) => Math.round(l.values.reduce((a, b) => a + b, 0) / l.values.length)
const latency: Series[] = [
  { name: 'P99', color: 'var(--series-4)', values: [410, 430, 455, 440, 420, 445, 470, 450, 430, 425, 440, 435] },
  { name: 'P95', color: 'var(--series-3)', values: [300, 320, 310, 290, 305, 330, 320, 300, 295, 315, 325, 310] },
  { name: 'P50', color: 'var(--series-1)', values: [180, 170, 195, 210, 190, 175, 185, 200, 205, 185, 170, 190] },
]

type Facet = { key: 'health' | 'env' | 'runtime'; title: string; options: string[] }
const facets: Facet[] = [
  { key: 'health', title: 'Health', options: ['Critical', 'Warning', 'Healthy', 'Unavailable'] },
  { key: 'env', title: 'Environment', options: ['production', 'staging'] },
  { key: 'runtime', title: 'Runtime', options: ['java', 'python', 'postgres', 'redis'] },
]

export function ServicesPage({ onOpen }: { onOpen: (s: Service) => void }) {
  const [q, setQ] = useState('')
  const [overviewOpen, setOverviewOpen] = useState(true)
  const [off, setOff] = useState(new Set<string>())
  const l = useLegend(latency)
  const [page, setPage] = useState(1)
  const toggle = (id: string) => setOff(s => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n })
  // Worst first, same order as the health map: Critical, Warning, Healthy, Unavailable.
  const rows = useMemo(() => services.filter(s => !off.has(`health:${s.health}`) && !off.has(`env:${s.env}`) && !off.has(`runtime:${s.runtime}`) && s.name.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => healthRank.indexOf(a.health) - healthRank.indexOf(b.health)), [off, q])
  // Rows per page = as many as fit in the space under the charts, so the table never leaves an empty gap.
  // A filter or search that shrinks the list never leaves you on an empty page.
  const [fill, size] = useRowsThatFit()
  const pages = Math.max(1, Math.ceil(rows.length / size)), current = Math.min(page, pages)
  const columns: Column<Service>[] = [
    { key: 'name', header: 'Service', width: 220, render: s => <span className="title is-regular"><i className="health-dot" style={{ background: healthColor[s.health] }} aria-hidden /><ServiceIcon runtime={s.runtime} /><strong className="truncate">{s.name}</strong></span> },
    { key: 'env', header: 'Environment', width: 120, render: s => s.env },
    { key: 'health', header: 'Health', width: 110, render: s => <HealthTag value={s.health} /> },
    { key: 'rps', header: 'Throughput', width: 170, render: s => <span className="spark-cell"><Sparkline values={s.trend} color={healthColor[s.health]} label={`${s.name} throughput trend`} />{s.rps}/s</span> },
    { key: 'lat', header: 'Avg. latency', width: 170, render: s => <span className="spark-cell"><Sparkline values={[...s.trend].reverse()} color={healthColor[s.health]} label={`${s.name} latency trend`} />{s.latency}ms</span> },
    { key: 'err', header: 'Error rate', align: 'right', width: 100, render: s => `${s.errors}%` },
  ]
  return (
    <div className="services">
      <aside className="facets" aria-label="Filters">
        <SearchInput value={q} onChange={setQ} placeholder="Search services" width="100%" />
        {facets.map(f => (
          <fieldset key={f.key}>
            <legend>{f.title}</legend>
            {f.options.map(o => {
              const id = `${f.key}:${o}`, n = services.filter(s => s[f.key] === o).length
              return <label key={o}><input type="checkbox" checked={!off.has(id)} onChange={() => toggle(id)} /><span className="truncate">{o}</span><span className="facet-count">{n}</span></label>
            })}
          </fieldset>
        ))}
      </aside>
      <main>
        {/* Collapsible "Overview", as on live: the summary charts fold away and the table gets the room. */}
        <Section id="services-overview" title="Overview" pinned removable={false} summary={<>
          {/* Folded: one tile per card, like the health tiles in the service drawer. */}
          <MetricTile name="Health" dot={healthColor.Critical} value={`${rows.filter(s => s.health === 'Critical').length} critical`} threshold={`of ${rows.length} services`} />
          <MetricTile name="Errors" dot="var(--error-1)" value={`${errorBars[0].values.reduce((a, b) => a + b, 0).toFixed(1)}K`} />
          <MetricTile name="Latency" dot="var(--series-3)" value={`P95 ${avgOf(latency[1])}ms`} />
        </>} controls={{ open: overviewOpen, first: true, last: true, onToggle: () => setOverviewOpen(!overviewOpen), onMove: () => {}, onRemove: () => {} }}>
        <div className="summary-charts"><Grid min={280}>
          <Card header={<Title info>Services health</Title>}>
            <div className="hex-box"><HealthMap rows={rows} onPick={onOpen} /></div>
            <Legend items={(['Critical', 'Warning', 'Healthy', 'Unavailable'] as Health[]).map(h => ({ name: h, color: healthColor[h], label: `${h} ${rows.filter(s => s.health === h).length}` }))} />
          </Card>
          <Card header={<Title info>Errors</Title>}>
            <TimeChart label="Errors across services" type="bar" series={errorBars} xTicks={TIME} health={HEALTH_STRIP} yTicks={ticks({ '0': 0, '2.5K': 2.5, '5K': 5 })} yMax={5} deployAt={DEPLOY} rollbackAt={ROLLBACK} format={v => `${v}K`} sync="services" />
            <Legend items={errorBars} />
          </Card>
          <Card header={<Title info>Latency</Title>}>
            <TimeChart label="Latency across services" series={l.visible} xTicks={TIME} health={HEALTH_STRIP} yTicks={ticks({ '0': 0, '250ms': 250, '500ms': 500 })} yMax={500} deployAt={DEPLOY} rollbackAt={ROLLBACK} format={v => `${v}ms`} sync="services" />
            <Legend items={latency} {...l} onAll={undefined} />
          </Card>
        </Grid></div>
        </Section>
        <Card flush>
          <Toolbar end={<><Button icon={Download}>Export</Button><Button icon={Settings2}>Manage columns</Button></>}><Title>Services</Title><Count>{rows.length}</Count>
            {/* Table search in the title bar; the same search as the one on the left. */}
            <SearchInput value={q} onChange={setQ} placeholder="Search" width={240} />
          </Toolbar>

          <div className="table-fill" ref={fill}>
            <DataTable label="Services" columns={columns} rows={rows.slice((current - 1) * size, current * size)} rowKey={s => s.name} minWidth={900}
              onRowClick={onOpen} rowLabel={s => `Open ${s.name}`} empty="No services match these filters" />
          </div>
          <Pagination text={rows.length ? `${(current - 1) * size + 1}-${Math.min(current * size, rows.length)} of ${rows.length}` : '0 of 0'} page={current} pages={pages} onPage={setPage} />
        </Card>
      </main>
    </div>
  )
}
