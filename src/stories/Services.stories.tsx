import type { Meta, StoryObj } from '@storybook/react-vite'
import { DrawerProvider } from '../components/Drawer'
import { ServicesPage } from '../pages/Services'

/** Services list, the page before the drilldown. Layout from the new Coralogix APM page; chart and column titles are guesses, because the live page only shows placeholders there. */
const meta: Meta = { title: 'Pages/Services', parameters: { layout: 'fullscreen' } }
export default meta

export const Services: StoryObj = { render: () => <DrawerProvider><ServicesPage onOpen={s => console.log('open', s.name)} /></DrawerProvider> }
