import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Engine } from '@/core/engine/types';
import type { Library } from '@/core/project/library';
import english from '@/i18n/en.json';
import { I18nProvider } from '@/i18n/I18nProvider';
import { App } from './App';
import { ImportPage } from './pages/import/ImportPage';
import { createRouter } from './router';

vi.mock('./pages/import/ImportPage', () => ({ ImportPage: vi.fn(() => 'Import page') }));
const engine: Engine = { speed: async () => 'fast', analyse: () => new Promise(() => {}) };
const library = { list: async () => [], open: async () => undefined } as unknown as Library;
const visit = (hash: string) => {
  // Setting location.hash would also announce the change later, and draw the page a second time.
  history.replaceState(null, '', `#${hash}`);
  render(
    <I18nProvider locale="en" messages={english}>
      <App router={createRouter(engine, library, { read: () => new Promise(() => {}) })} />
    </I18nProvider>,
  );
};
beforeEach(() => void vi.stubGlobal('scrollTo', () => {}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test.each(['/', '/processing', '/unknown'])('opens %s at import when there is no song', async (path) => {
  visit(path);
  expect(await screen.findByText('Import page')).toBeInTheDocument();
  expect(location.hash).toBe('#/');
});

test.each(['review', 'edit', 'practice'])('explains when the song at /songs/…/%s is not here', async (page) => {
  visit(`/songs/gone/${page}`);
  expect(await screen.findByRole('alert')).toHaveTextContent('That song isn’t in this browser');
  expect(location.hash).toBe('#/songs');
});

test('shows a way out when a page crashes', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.mocked(ImportPage).mockImplementation(() => {
    throw new Error('broken');
  });
  visit('/');
  expect(await screen.findByRole('link', { name: 'Start again' })).toBeInTheDocument();
});
