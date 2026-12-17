import type { DrawerTab } from '../components/Drawer'
import { Errors } from '../sections/Errors'

/** Same content as the Errors section. Opened from an Error rate dot in the Health timeline and from the error bars in Throughput. */
export const errorsTab = (): DrawerTab => ({ id: 'errors', title: 'Errors breakdown', body: <div className="drawer-body"><Errors /></div> })
