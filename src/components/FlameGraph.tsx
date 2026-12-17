import { useState } from 'react'
import { useWidth } from './charts'

export type Frame = { depth: number; start: number; width: number; name: string; color: string }
/** Click a frame to zoom into it. Frames that don't match `query` fade. */
export function FlameGraph({ frames, query, focus, onFocus }: { frames: Frame[]; query: string; focus: Frame | null; onFocus: (f: Frame | null) => void }) {
  const [ref, px] = useWidth()
  const [tip, setTip] = useState<Frame | null>(null)
  const s0 = focus?.start ?? 0, w0 = focus?.width ?? 1
  const q = query.trim().toLowerCase()
  const depth = Math.max(...frames.map(f => f.depth)) + 1
  return (
    <div className="flame-wrap">
      <div className="flame" ref={ref} style={{ height: depth * 20 }} onPointerLeave={() => setTip(null)}>
        {frames.map((f, i) => {
          const a = Math.max((f.start - s0) / w0, 0), b = Math.min((f.start + f.width - s0) / w0, 1)
          if (b - a <= 0.001) return null
          const wide = (b - a) * px > 28
          return (
            <button type="button" key={i} aria-label={f.name} onPointerEnter={() => setTip(f)} onClick={() => onFocus(f.depth === 0 || f === focus ? null : f)}
              style={{ left: `${a * 100}%`, width: `calc(${(b - a) * 100}% - 1px)`, top: f.depth * 20, background: f.color, color: f.depth ? undefined : 'var(--text-on-color)', opacity: q && !f.name.toLowerCase().includes(q) ? 0.25 : 1 }}>
              {wide && f.name}
            </button>
          )
        })}
      </div>
      <p className="flame-tip">{tip ? `${tip.name} · ${(tip.width * 100).toFixed(1)}% of total` : 'Select a frame to zoom in'}</p>
    </div>
  )
}
