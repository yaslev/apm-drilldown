import type { StorybookConfig } from '@storybook/react-vite'

/** This prototype's own Storybook. Standalone: not connected to any other repo or package. */
const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', 'storybook-addon-pseudo-states'],
  framework: { name: '@storybook/react-vite', options: {} },
}
export default config
