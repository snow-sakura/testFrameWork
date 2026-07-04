/**
 * .storybook/preview.ts
 *
 * Global configuration applied to every story: parameters, decorators,
 * loaders and global types. Keep cross-cutting concerns (theme, i18n,
 * router, API mocking, a11y) here so individual stories stay focused on
 * component state.
 *
 * Replace the React-specific bits if you use Vue/Svelte/Angular.
 */
import type { Preview } from '@storybook/react';
import { initialize, mswLoader } from 'msw-storybook-addon';

// Start the MSW service worker once for all stories (API mocking).
// Set handlers per-story via `parameters.msw.handlers`.
initialize({ onUnhandledRequest: 'bypass' });

const preview: Preview = {
  parameters: {
    // Infer Actions from any arg matching /^on[A-Z].*/ (e.g. onClick, onChange).
    actions: { argTypesRegex: '^on[A-Z].*' },
    // Auto-generate docs controls from matchers.
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    backgrounds: {
      default: 'light',
      values: [
        { name: 'light', value: '#ffffff' },
        { name: 'dark', value: '#0b0b0b' },
      ],
    },
    // Fail CI on serious accessibility violations (addon-a11y).
    a11y: { test: 'error' },
    layout: 'centered',
  },

  // Global decorators wrap every story. Add providers here so authors
  // never repeat them. Order matters: outermost provider first.
  decorators: [
    (Story, context) => {
      const theme = context.globals.theme ?? 'light';
      return (
        <ThemeProvider theme={theme}>
          <Story />
        </ThemeProvider>
      );
    },
  ],

  // Run MSW handlers declared in `parameters.msw.handlers` before render.
  loaders: [mswLoader],

  // Toolbar control to flip global theme across all stories.
  globalTypes: {
    theme: {
      description: 'Global theme for components',
      defaultValue: 'light',
      toolbar: {
        title: 'Theme',
        icon: 'circlehollow',
        items: ['light', 'dark'],
        dynamicTitle: true,
      },
    },
  },
};

export default preview;
