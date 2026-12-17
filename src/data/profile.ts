import type { Frame } from '../components/FlameGraph'
const color: Record<string, string> = { o: 'var(--c-orange-400)', l: 'var(--c-orange-300)', r: 'var(--c-red-400)', p: 'var(--c-red-300)', y: 'var(--c-yellow-400)', g: 'var(--c-grey-500)' }
const ep = 'ep_scan_ready_list.constprop.0', spin = '_raw_spin_unlock_irqrestore', h2 = '(*http2writeResHeaders).writeHeaderBlock-fm', net = 'net/http.checkConnErrorWriter.Writ', proto = 'google.golang.org/protobuf/proto.mergeOptions.mergeMessage', run = '*http2serverConn).runHandler.funcnet/http.'
/** Each level: [start %, width %, colour, name]. */
const levels: [number, number, string, string][][] = [
  [[0, 100, 'g', 'Root']],
  [[0, 66.5, 'o', `${ep} L#24`], [66.7, 33.3, 'r', `${spin} L#1`]],
  [[0, 66.5, 'l', `${net} L#73`], [66.7, 9.6, 'o', ep], [76.5, 9.8, 'y', h2], [87.5, 9.5, 'p', spin], [97.3, 2.7, 'o', run]],
  [[0, 66.5, 'o', `${run} L#62`], [66.7, 4.8, 'o', ep], [71.7, 4.4, 'r', proto], [76.5, 9.8, 'y', h2], [89, 8, 'p', spin], [97.3, 2, 'o', run]],
  [[0, 66.5, 'r', `${spin} L#1`], [66.7, 4.8, 'o', ep], [71.7, 4.4, 'r', proto], [76.5, 9.8, 'y', h2], [89, 8, 'p', net], [97.3, 2, 'o', run]],
  [[0, 4, 'o', ep], [4.2, 62.3, 'r', `${proto} L#5`], [66.7, 4, 'o', ep], [71.7, 4.4, 'p', spin], [76.5, 9.8, 'y', h2], [89, 8, 'p', net], [97.3, 2, 'o', run]],
  [[0, 3, 'o', ep], [4.2, 50.8, 'p', 'runtime.(*pageAlloc).alloc L#66'], [55.2, 11.3, 'y', h2], [66.7, 3, 'o', run], [74, 2.4, 'r', spin], [77.2, 4.2, 'l', run], [81.6, 4.6, 'o', ep], [91, 6, 'p', net]],
  [[0, 1.2, 'o', ep], [4.2, 50.8, 'r', 'runtime.stealWork L#55'], [57.4, 9.1, 'y', h2], [68.3, 1.3, 'r', run], [75, 1.2, 'p', spin], [78, 3.4, 'y', 'xfs_file_read'], [84, 2.2, 'o', ep], [93, 4, 'y', h2]],
  [[4.2, 50.8, 'r', '*http2serverConn).handlerDone L#34'], [60, 6.5, 'y', h2], [68.3, 1.3, 'r', run], [79.5, 1.9, 'y', 'xfs_file_read'], [84, 2.2, 'o', ep], [96.5, 1, 'p', net]],
  [[4.2, 50.8, 'r', '(*actualStateOfWorld).PodExistsInVolume L#91'], [64.5, 2, 'o', ep], [68.3, 1.3, 'p', spin], [84, 2.2, 'r', spin], [96.5, 1, 'p', net]],
  [[8.7, 3.6, 'y', h2], [12.5, 42.5, 'y', `${h2} L#3`], [65.5, 1, 'o', ep], [84, 2.2, 'p', spin]],
]
export const frames: Frame[] = levels.flatMap((l, depth) => l.map(([s, w, c, name]) => ({ depth, start: s / 100, width: w / 100, name, color: color[c] })))
export const functions = [
  { name: 'google.golang.org/grpc/internal', self: '2.90 m', total: '2.90 m', a: 70, b: 70, color: color.r }, { name: 'ep_scan_ready_list.constprop.0', self: '1.03 m', total: '1.06 m', a: 62, b: 62, color: color.o },
  { name: 'net/http.checkConnErrorWriter.Writ', self: '0.66 m', total: '4.67 m', a: 50, b: 74, color: color.r }, { name: '*http2serverConn).runHandler', self: '48.5 s', total: '56.2 s', a: 60, b: 64, color: color.y }, { name: '_raw_spin_unlock_irqrestore', self: '39.1 s', total: '46.8 s', a: 56, b: 60, color: color.y },
]
