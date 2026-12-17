import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ComponentType } from 'react'
import { App } from '../App'
import { Dependencies } from '../sections/Dependencies'
import { Errors } from '../sections/Errors'
import { Databases, ExternalCalls } from '../sections/ExternalCalls'
import { HealthSection } from '../sections/HealthSection'
import { Infrastructure } from '../sections/Infrastructure'
import { Logs } from '../sections/Logs'
import { Messaging } from '../sections/Messaging'
import { Overview } from '../sections/Overview'
import { Profiling } from '../sections/Profiling'
import { RuntimeSection } from '../sections/Runtime'
import { Slo } from '../sections/Slo'
import { Transactions } from '../sections/Transactions'

/** The whole service page, and each of its sections on its own. */
const meta: Meta = { title: 'Prototype/APM drilldown', parameters: { layout: 'fullscreen' } }
export default meta
type Story = StoryObj

export const FullPage: Story = { render: () => <App /> }
const body = (Body: ComponentType): Story => ({ parameters: { layout: 'padded' }, render: () => <div className="section"><div className="section-body"><Body /></div></div> })
export const ServiceOverview = body(Overview)
export const Health = body(HealthSection)
export const ErrorsSection = { ...body(Errors), name: 'Errors' }
export const InfrastructureSection = { ...body(Infrastructure), name: 'Infrastructure' }
export const TransactionsSection = { ...body(Transactions), name: 'Transactions' }
export const DependenciesSection = { ...body(Dependencies), name: 'Dependencies' }
export const ExternalCallsSection = { ...body(ExternalCalls), name: 'External calls' }
export const DatabasesSection = { ...body(Databases), name: 'Databases' }
export const Runtime = body(RuntimeSection)
export const MessagingSection = { ...body(Messaging), name: 'Messaging' }
export const LogsSection = { ...body(Logs), name: 'Logs' }
export const SloSection = { ...body(Slo), name: 'SLO' }
export const ProfilingSection = { ...body(Profiling), name: 'Profiling' }
