import { act, render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { decodeSong } from '@/core/audio/decode';
import { type Analysis, type Engine, EngineError, type Update } from '@/core/engine/types';
import { openPracticeFile, savePracticeFile } from '@/core/project/practiceFile';
import { type ProjectStore, useProjectStore } from '@/core/project/projectStore';
import type { Source } from '@/core/project/sources';
import english from '@/i18n/en.json';
import { I18nProvider } from '@/i18n/I18nProvider';
import { download } from '@/shared/download';
import { sampleCredit, sampleProject } from '@/test/projects';
import { ProjectProvider } from './ProjectProvider';

vi.mock('@/core/audio/decode', () => ({ decodeSong: vi.fn() }));
vi.mock('@/core/project/practiceFile', () => ({
  openPracticeFile: vi.fn(),
  savePracticeFile: vi.fn(() => new Blob()),
}));
vi.mock('@/shared/download', () => ({ download: vi.fn() }));

const { melody, grid, backing } = sampleProject();
const source: Source = {
  title: 'Winter Song',
  fileName: 'Winter Song.mp3',
  credit: sampleCredit,
  load: async () => new ArrayBuffer(1),
};

/** An engine that waits for the test to say what happens. */
function setUp() {
  const engine = {} as {
    update: (u: Update) => void;
    finish: (a: Analysis) => void;
    fail: (e: Error) => void;
    signal: AbortSignal;
  };
  const analyse: Engine['analyse'] = (_audio, update, signal) =>
    new Promise((finish, fail) => {
      Object.assign(engine, { update, finish, fail, signal });
      signal.addEventListener('abort', () => fail(signal.reason));
    });
  let store!: ProjectStore;
  const Page = () => {
    store = useProjectStore();
    return null;
  };
  const router = createMemoryRouter([
    {
      path: '*',
      element: (
        <ProjectProvider engine={{ analyse }}>
          <Page />
        </ProjectProvider>
      ),
    },
  ]);
  render(
    <I18nProvider locale="en" messages={english}>
      <RouterProvider router={router} />
    </I18nProvider>,
  );
  return {
    engine,
    router,
    store: () => store,
    path: () => router.state.location.pathname,
    begin: () => act(async () => void store.process(source)),
  };
}
const closingWarns = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));

beforeEach(() => {
  vi.mocked(decodeSong).mockResolvedValue({ left: new Float32Array(44100 * 2), right: new Float32Array(44100 * 2) });
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.mocked(download).mockClear();
});

test('follows a song from import to review', async () => {
  const { begin, engine, store, path } = setUp();
  await begin();
  expect(path()).toBe('/processing');
  expect(store().job).toMatchObject({
    source,
    seconds: 2,
    log: [{ id: 'log.opened', values: { name: 'Winter Song.mp3', time: '0:02' } }],
  });

  act(() => engine.update({ step: 'separate', fraction: 0.5 }));
  act(() => engine.update({ step: 'separate', fraction: 1, log: { id: 'log.separated' } }));
  expect(store().job).toMatchObject({
    progress: { step: 'separate', fraction: 1 },
    log: [{ id: 'log.opened' }, { id: 'log.separated' }],
  });

  await act(async () => engine.finish({ melody, grid, backing }));
  expect(path()).toBe('/review');
  expect(store().job).toBeUndefined();
  expect(store().open).toMatchObject({
    openedFromFile: false,
    project: { title: 'Winter Song', credit: sampleCredit, duration: 2, settings: { difficulty: 'Beginner' } },
  });
  expect(store().open!.musicXml).toContain('Winter Song');
});

test.each([
  [new EngineError('download'), 'download', true],
  [new EngineError('no-melody'), 'no-melody', false],
  [new Error('out of memory'), 'failed', true],
])('returns to import after %s', async (error, reason, canRetry) => {
  const { begin, engine, store, path } = setUp();
  await begin();
  await act(async () => engine.fail(error));
  expect(path()).toBe('/');
  expect(store().job).toBeUndefined();
  expect(store().problem).toEqual({ reason, retry: canRetry ? source : undefined });
});

test('says when the song itself cannot be read', async () => {
  vi.mocked(decodeSong).mockRejectedValue(new EngineError('unreadable'));
  const { begin, store } = setUp();
  await begin();
  expect(store().problem).toEqual({ reason: 'unreadable', retry: undefined });
});

test('cancels when the processing page is left, without calling it a problem', async () => {
  const { begin, engine, router, store } = setUp();
  await begin();
  await act(() => router.navigate('/'));
  expect(engine.signal.aborted).toBe(true);
  expect(store().job).toBeUndefined();
  act(() => engine.update({ step: 'notes', fraction: 1 }));
  expect(store()).toMatchObject({ job: undefined, problem: undefined, open: undefined });
});

test('warns before closing the window only when there is something to lose', async () => {
  const { begin, router } = setUp();
  expect(closingWarns()).toBe(false);
  await begin();
  expect(closingWarns()).toBe(true);
  await act(() => router.navigate('/'));
  expect(closingWarns()).toBe(false);
});

test('opens a practice file straight into practice', async () => {
  vi.mocked(openPracticeFile).mockResolvedValue(sampleProject());
  const { store, path } = setUp();
  await act(() => store().openFile(new File([], 'a.counterpart')));
  expect(path()).toBe('/practice');
  expect(store().open).toMatchObject({ openedFromFile: true, project: { title: 'Winter Song' } });
});

test('stays on import when a practice file cannot be opened', async () => {
  vi.mocked(openPracticeFile).mockRejectedValue(new EngineError('not-practice'));
  const { store, path } = setUp();
  await act(() => store().openFile(new File([], 'a.counterpart')));
  expect(path()).toBe('/');
  expect(store().problem).toEqual({ reason: 'not-practice' });
});

test('rewrites the score for a new difficulty, but not for other settings', async () => {
  vi.mocked(openPracticeFile).mockResolvedValue(sampleProject());
  const { store } = setUp();
  await act(() => store().openFile(new File([], 'a.counterpart')));
  const { score } = store().open!;
  act(() => store().changeSettings({ accompaniment: 'none' }));
  expect(store().open!.project.settings).toEqual({ difficulty: 'Beginner', accompaniment: 'none', position: 0 });
  expect(store().open!.score).toBe(score);
  act(() => store().changeSettings({ difficulty: 'Expert' }));
  expect(store().open!.score).not.toBe(score);
});

test('saves the practice at the current place', async () => {
  vi.mocked(openPracticeFile).mockResolvedValue(
    sampleProject({ settings: { difficulty: 'Expert', accompaniment: 'none', position: 3 } }),
  );
  const { store } = setUp();
  store().save();
  expect(download).not.toHaveBeenCalled();
  await act(() => store().openFile(new File([], 'a.counterpart')));
  store().save(12);
  expect(download).toHaveBeenCalledWith('winter-song.counterpart', expect.any(Blob));
  expect(vi.mocked(savePracticeFile).mock.lastCall![0].settings.position).toBe(12);
  store().save();
  expect(vi.mocked(savePracticeFile).mock.lastCall![0].settings.position).toBe(3);
});

test('throws the score away to start again', async () => {
  vi.mocked(openPracticeFile).mockResolvedValue(sampleProject());
  const { store, path } = setUp();
  await act(() => store().openFile(new File([], 'a.counterpart')));
  await act(async () => store().discard());
  expect(path()).toBe('/');
  expect(store().open).toBeUndefined();
});
