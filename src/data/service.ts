/* Requests and errors per minute, 07:00–07:15, for the incident in shared.ts. About 3,600 requests a minute
   (60/s). No errors before the deploy; first errors at 07:04; the Redis failures 07:05–07:07; a few stragglers in
   the rollback minute; none after. Numbers in thousands, as the Throughput bars draw them. */
export const errorBars = [0, 0, 0, 0, 0.15, 0.366, 0.368, 0.03, 0, 0, 0, 0, 0, 0, 0]
const REQUESTS = [3.58, 3.61, 3.6, 3.59, 3.6, 3.6, 3.6, 3.6, 3.62, 3.6, 3.59, 3.61, 3.6, 3.58, 3.6]
/** Failed requests take the place of successful ones, so each minute's total stays about the same. */
export const successBars = REQUESTS.map((r, i) => +(r - errorBars[i]).toFixed(3))
export const totalErrors = Math.round(errorBars.reduce((a, b) => a + b, 0) * 1000)
/** The rate in the critical window, 07:05–07:07: the number the Error rate policy breached. */
export const errorRate = (Math.round((errorBars[5] + errorBars[6]) * 1000) / ((REQUESTS[5] + REQUESTS[6]) * 1000) * 100).toFixed(1)
