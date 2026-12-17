import { curve } from './shared'

// One bar per minute, 07:00–07:15. Errors stay near zero except in the warning (07:04) and critical (07:05–07:06) minutes.
export const errorBars = curve({ base: 0.02, peak: 2.2, n: 15, bar: true, seed: 3, noise: 0.08 })
// Failed requests take the place of successful ones, so the total stays about the same.
export const successBars = curve({ base: 3.6, peak: 3.6, n: 15, bar: true, seed: 7, noise: 0.14, digits: 1 }).map((v, i) => +Math.max(0.3, v - errorBars[i] * 0.9).toFixed(1))
export const totalErrors = Math.round(errorBars.reduce((a, b) => a + b, 0) * 1000)
export const errorRate = (totalErrors / (totalErrors + successBars.reduce((a, b) => a + b, 0) * 1000) * 100).toFixed(1)
