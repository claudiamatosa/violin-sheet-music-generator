import '@fontsource-variable/inter';
import '@fontsource-variable/playfair-display';
import type { Preview } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import english from '../src/i18n/en.json';
import { I18nProvider } from '../src/i18n/I18nProvider';
import { pseudoTranslate } from '../src/i18n/pseudo';
import '../src/design-system/tokens/tokens.css';
import '../src/design-system/base.css';

const preview: Preview = {
  initialGlobals: { locale: 'en' },
  globalTypes: {
    locale: {
      toolbar: {
        title: 'Language',
        icon: 'globe',
        items: [
          { value: 'en', title: 'English' },
          { value: 'en-XA', title: 'Pseudo' },
        ],
        dynamicTitle: true,
      },
    },
  },
  decorators: [
    (Story, { parameters, globals }) => (
      <I18nProvider locale={globals.locale} messages={globals.locale === 'en-XA' ? pseudoTranslate(english) : english}>
        <MemoryRouter initialEntries={[parameters.path ?? '/']}>
          <div style={{ maxWidth: parameters.width ?? 600 }}>
            <Story />
          </div>
        </MemoryRouter>
      </I18nProvider>
    ),
  ],
  parameters: { layout: 'padded', a11y: { test: 'error' } },
};
export default preview;
