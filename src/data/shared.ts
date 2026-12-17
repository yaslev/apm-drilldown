import type { HealthSpan } from '../components/charts'
export const TIME = ['07:00:00', '07:05:00', '07:10:00', '07:15:00'].map((label, i) => ({ at: i / 3, label }))
export const DEPLOY = 0.28
export const HEALTH_STRIP: HealthSpan[] = [{ from: 0.12, to: 0.2, color: 'var(--status-warning)' }, { from: 0.35, to: 0.47, color: 'var(--status-critical)' }]
export const ticks = (o: Record<string, number>) => Object.entries(o).map(([label, at]) => ({ label, at }))
/** Scales and shifts one hand-drawn line into a family of related lines. */
export const shift = (v: number[], by: number, scale = 1) => v.map(n => +(n * scale + by).toFixed(2))
