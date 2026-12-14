import type { Preview } from '@storybook/angular-vite';
import '../src/styles.css';

/**
 * Applies the dark class to the document root when the selected theme is dark.
 * @param theme Selected theme from the Storybook toolbar.
 */
const applyTheme = (theme: unknown): void => {
  document.documentElement.classList.toggle('dark', theme === 'dark');
};

/** Storybook preview: global theme toggle, controls, and a11y checks. */
const preview: Preview = {
  decorators: [
    (story, context) => {
      applyTheme(context.globals.theme);
      return story();
    },
  ],
  globalTypes: {
    theme: {
      name: 'Theme',
      description: 'Color theme for every story',
      defaultValue: 'dark',
      toolbar: {
        title: 'Theme',
        icon: 'moon',
        dynamicTitle: true,
        items: [
          { value: 'light', title: 'Light', icon: 'sun' },
          { value: 'dark', title: 'Dark', icon: 'moon' },
        ],
      },
    },
  },
  initialGlobals: {
    theme: 'dark',
  },
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },

    a11y: {
      // 'todo' - show a11y violations in the test UI only
      // 'error' - fail CI on a11y violations
      // 'off' - skip a11y checks entirely
      test: 'todo',
    },
  },
};

export default preview;
