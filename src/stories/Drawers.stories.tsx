import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, type ReactNode } from 'react'
import { DrawerProvider, useDrawer, type DrawerTab } from '../components/Drawer'
import { dependencyTab } from '../drawers/Dependency'
import { errorsTab } from '../drawers/ErrorsBreakdown'
import { errorTypeTab } from '../drawers/ErrorType'
import { LatencyPolicy } from '../drawers/LatencyPolicy'
import { podsCpuTab } from '../drawers/Pods'

/** Side drawer from the live Coralogix resource drawer: 75% wide, grey tab bar, link / expand / close. Each story opens one drawer from the Figma Make file. */
const meta: Meta = { title: 'Drawers', parameters: { layout: 'fullscreen' } }
export default meta
type Story = StoryObj

function Opens({ tabs }: { tabs: DrawerTab[] }) {
  const { open, openTab } = useDrawer()
  useEffect(() => { open(tabs[0]); tabs.slice(1).forEach(openTab) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <p style={{ padding: 16 }}>Close the drawer and reload the story to open it again.</p>
}
const Frame = ({ children }: { children: ReactNode }) => <DrawerProvider>{children}</DrawerProvider>
const story = (...tabs: DrawerTab[]): Story => ({ render: () => <Frame><Opens tabs={tabs} /></Frame> })

/** From a P95 Latency dot in Health. Click a transaction for its segments. */
export const LatencyPolicyDrawer = story({ id: 'latency', title: 'Average latency above 450µs', body: <LatencyPolicy /> })
/** From an Error rate dot in Health, or an error bar in Throughput. Click a row for the error type tab. */
export const ErrorsBreakdown = story(errorsTab())
/** Two tabs: the breakdown and one error type. */
export const ErrorTypeTab = story(errorsTab(), errorTypeTab('404: Not Found'))
/** From a CPU dot in Health. Click a pod for its details. */
export const PodsCpu = story(podsCpuTab())
/** From the cassandra row in Dependencies. */
export const Database = story(dependencyTab('cassandra'))
/** From the trafficSimulator row in Dependencies. */
export const ExternalCall = story(dependencyTab('trafficSimulator'))
