import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router';
import { vi } from 'vitest';
import { ProjectContext, type ProjectStore } from '@/core/project/projectStore';
import english from '@/i18n/en.json';
import { I18nProvider } from '@/i18n/I18nProvider';

/** Renders part of a page with English text, a route and a project store that only records what it is asked. */
export function renderInApp(ui: ReactNode, { path = '/', ...state }: { path?: string } & Partial<ProjectStore> = {}) {
  const store = {
    saving: 'saved' as const,
    process: vi.fn<ProjectStore['process']>(),
    readAnyway: vi.fn<ProjectStore['readAnyway']>(),
    speed: vi.fn<ProjectStore['speed']>(async () => 'fast'),
    openFile: vi.fn<ProjectStore['openFile']>(),
    openSong: vi.fn<ProjectStore['openSong']>(),
    readSongs: vi.fn<ProjectStore['readSongs']>(),
    renameSong: vi.fn<ProjectStore['renameSong']>(),
    deleteSong: vi.fn<ProjectStore['deleteSong']>(),
    changeSettings: vi.fn<ProjectStore['changeSettings']>(),
    changeScore: vi.fn<ProjectStore['changeScore']>(),
    undo: vi.fn<ProjectStore['undo']>(),
    redo: vi.fn<ProjectStore['redo']>(),
    resetScore: vi.fn<ProjectStore['resetScore']>(),
    saveFile: vi.fn<ProjectStore['saveFile']>(),
    ...state,
  };
  const router = createMemoryRouter(
    [{ element: <Outlet context={store.open} />, children: [{ path: '*', element: ui }] }],
    { initialEntries: [path] },
  );
  const view = render(
    <I18nProvider locale="en" messages={english}>
      <ProjectContext value={store}>
        <RouterProvider router={router} />
      </ProjectContext>
    </I18nProvider>,
  );
  return { ...view, store, user: userEvent.setup({ applyAccept: false }), path: () => router.state.location.pathname };
}
