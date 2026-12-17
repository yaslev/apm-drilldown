import { useState } from 'react'
import { Locate, Minus, Plus } from 'lucide-react'
import type { Health } from '../data/types'
import { IconButton } from './controls'
import { ServiceIcon, type Runtime } from './ServiceIcon'
import { HealthTag } from './tags'

export type MapNode = { id: string; name: string; runtime: Runtime; health: Health; level: 0 | 1 | 2; stats?: string[]; from?: string }
const W = 168, H = 84, GAP_X = 48, GAP_Y = 12
/** Services in columns, left to right, joined to the service that calls them. */
export function ContextMap({ nodes, highlight }: { nodes: MapNode[]; highlight?: string }) {
  const [zoom, setZoom] = useState(1)
  const rows = Math.max(...[0, 1, 2].map(l => nodes.filter(n => n.level === l).length))
  const pos = new Map(nodes.map(n => [n.id, { x: 12 + n.level * (W + GAP_X), y: 12 + nodes.filter(m => m.level === n.level).indexOf(n) * (H + GAP_Y) }]))
  const width = 3 * W + 2 * GAP_X + 24, height = rows * (H + GAP_Y) + 52
  return (
    <div className="map">
      <div className="map-scroll" tabIndex={0} role="region" aria-label="Context map">
        <div style={{ width: width * zoom, height: height * zoom }}>
          <div style={{ width, height, transform: `scale(${zoom})`, transformOrigin: '0 0', position: 'relative' }}>
            <svg className="map-lines" width={width} height={height} aria-hidden>
              {nodes.filter(n => n.from).map(n => {
                const a = pos.get(n.from!)!, b = pos.get(n.id)!, x1 = a.x + W, mid = x1 + GAP_X / 2, y1 = a.y + H / 2, y2 = b.y + H / 2
                return <path key={n.id} className={n.id === highlight ? 'is-on' : undefined} strokeDasharray={n.health === 'Unavailable' ? '2 4' : undefined} d={`M${x1} ${y1}H${mid}V${y2}H${b.x}`} />
              })}
            </svg>
            {nodes.map(n => (
              <div key={n.id} className={`map-node${n.id === highlight ? ' is-on' : ''}`} style={{ left: pos.get(n.id)!.x, top: pos.get(n.id)!.y, width: W, height: H }}>
                <strong title={n.name}><ServiceIcon runtime={n.runtime} size={14} />{n.name}</strong>
                <HealthTag value={n.health} />
                {n.stats && <small>{n.stats.map(s => <span key={s}>{s}</span>)}</small>}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="map-controls">
        <IconButton icon={Plus} label="Zoom in" disabled={zoom >= 1.5} onClick={() => setZoom(z => z + 0.25)} />
        <IconButton icon={Minus} label="Zoom out" disabled={zoom <= 0.5} onClick={() => setZoom(z => z - 0.25)} />
        <IconButton icon={Locate} label="Reset zoom" onClick={() => setZoom(1)} />
      </div>
      <div className="map-key"><i />Non instrumented</div>
    </div>
  )
}
