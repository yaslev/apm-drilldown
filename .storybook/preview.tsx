import { useEffect } from 'react'
import type { Decorator, Preview } from '@storybook/react-vite'
import '@fontsource-variable/nunito-sans'
import '../src/tokens.css'
import '../src/styles.css'

/** Same switch as the app header: sets data-theme on <html>, which tokens.css reads. */
const withTheme: Decorator = (Story, { globals }) => {
  const theme = globals.theme ?? 'dark'
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  return <Story />
}

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Light or dark theme',
      toolbar: { title: 'Theme', icon: 'mirror', items: [{ value: 'dark', title: 'Dark' }, { value: 'light', title: 'Light' }], dynamicTitle: true },
    },
  },
  initialGlobals: { theme: 'dark' },
  decorators: [withTheme],
  parameters: {
    layout: 'padded',
    backgrounds: { disable: true },
    options: { storySort: { order: ['Prototype', 'Layout', 'Controls', 'Tags', 'Data', 'Charts', 'Health', 'Dependencies', 'Profiling'] } },
  },
}
export default preview
