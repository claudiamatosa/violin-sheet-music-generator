import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Engine } from '@/core/engine/types';
import english from '@/i18n/en.json';
import { I18nProvider } from '@/i18n/I18nProvider';
import { App } from './App';
import { ImportPage } from './pages/import/ImportPage';
import { createRouter } from './router';

vi.mock('./pages/import/ImportPage', () => ({ ImportPage: vi.fn(() => 'Import page') }));
const engine: Engine = { analyse: () => new Promise(() => {}) };
const visit = (hash: string) => {
  location.hash = hash;
  render(
    <I18nProvider locale="en" messages={english}>
      <App router={createRouter(engine)} />
    </I18nProvider>,
  );
};
beforeEach(() => void vi.stubGlobal('scrollTo', () => {}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test.each(['/', '/processing', '/review', '/practice', '/unknown'])(
  'opens %s at import when there is no song',
  async (path) => {
    visit(path);
    expect(await screen.findByText('Import page')).toBeInTheDocument();
    expect(location.hash).toBe('#/');
  },
);

test('shows a way out when a page crashes', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.mocked(ImportPage).mockImplementation(() => {
    throw new Error('broken');
  });
  visit('/');
  expect(await screen.findByRole('link', { name: 'Start again' })).toBeInTheDocument();
});
