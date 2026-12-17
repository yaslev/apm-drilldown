import { DrawerHeader, type DrawerTab } from '../components/Drawer'
import { rangeOf } from '../data/shared'
import { Tag } from '../components/tags'
import { Errors } from '../sections/Errors'

type Focus = { from: number; to: number; label?: string; level?: 'Warning' | 'Critical' }
/** Same content as the Errors section. Opened from an Error rate dot in the Health timeline and from the red bars in Throughput, which pass the minute that was clicked. */
export const errorsTab = (focus?: Focus): DrawerTab => ({
  id: 'errors', title: focus?.label ? `Errors breakdown · ${focus.label.replace(/:00(?= |$)/g, '')}` : 'Errors breakdown',
  body: <>
    {focus?.label && <DrawerHeader title="Errors breakdown" range={rangeOf(focus)} chips={<Tag tone={focus.level === 'Warning' ? 'orange' : 'red'}>{focus.label}</Tag>} />}
    <div className="drawer-body"><Errors focus={focus} fill /></div>
  </>,
})
