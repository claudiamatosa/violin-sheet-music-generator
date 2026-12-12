import '@fontsource-variable/inter';
import '@fontsource-variable/playfair-display';
// Base styles come first, so components can override them.
import '@/design-system/tokens/tokens.css';
import '@/design-system/base.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { browserEngine } from '@/core/engine/browserEngine';
import { browserLibrary } from '@/core/project/library';
import { I18nProvider } from '@/i18n/I18nProvider';
import { loadLocale } from '@/i18n/locales';
import { App } from './App';
import { createRouter } from './router';

async function chooseEngine() {
  const isTest = import.meta.env.MODE === 'e2e' && !location.search.includes('engine=real');
  return isTest ? (await import('@/core/engine/e2eEngine')).e2eEngine : browserEngine;
}

/** homr-web, or its stand-in in end-to-end tests unless they ask for the real one. */
async function chooseSheetReader() {
  const isTest = import.meta.env.MODE === 'e2e' && !location.search.includes('sheet=real');
  return isTest
    ? (await import('@/core/sheet/e2eSheetReader')).e2eSheetReader
    : (await import('@/core/sheet/browserSheetReader')).browserSheetReader;
}

const [engine, reader, language] = await Promise.all([chooseEngine(), chooseSheetReader(), loadLocale()]);
const router = createRouter(engine, browserLibrary(), reader);
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider {...language}>
      <App router={router} />
    </I18nProvider>
  </StrictMode>,
);
