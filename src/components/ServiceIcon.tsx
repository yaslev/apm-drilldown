import { Coffee } from 'lucide-react'
import { siPostgresql, siPython } from 'simple-icons'

export type Runtime = 'java' | 'python' | 'postgres'
// Real logos from simple-icons, as the live Coralogix catalog shows them. Java's own logo is not in
// simple-icons (trademark), so Java is an orange coffee cup.
const art: Record<Exclude<Runtime, 'java'>, { path: string; color: string; title: string }> = {
  python: { path: siPython.path, color: `#${siPython.hex}`, title: 'Python' },
  postgres: { path: siPostgresql.path, color: `#${siPostgresql.hex}`, title: 'PostgreSQL' },
}
/** Runtime logo next to a service name. */
export const ServiceIcon = ({ runtime, size = 16 }: { runtime: Runtime; size?: number }) => runtime === 'java'
  ? <Coffee size={size} color="var(--c-orange-400)" strokeWidth={2.25} role="img" aria-label="Java" style={{ flex: 'none' }} />
  : (
  <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label={art[runtime].title} style={{ flex: 'none' }}>
    <path d={art[runtime].path} fill={art[runtime].color} />
  </svg>
)
