import { act, render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { decodeSong } from '@/core/audio/decode';
import { type Analysis, type Engine, EngineError, type Update } from '@/core/engine/types';
import type { Library } from '@/core/project/library';
import { openPracticeFile, savePracticeFile } from '@/core/project/practiceFile';
import { type ProjectStore, useProjectStore } from '@/core/project/projectStore';
import type { Source } from '@/core/project/sources';
import type { Project } from '@/core/project/types';
import { remove } from '@/core/score/edit';
import type { Score } from '@/core/score/types';
import type { SheetReader, SheetReading, SheetUpdate } from '@/core/sheet/types';
import english from '@/i18n/en.json';
import { I18nProvider } from '@/i18n/I18nProvider';
import { download } from '@/shared/download';
import { bytes, musicXml, note, odeToJoy } from '@/test/musicXml';
import { sampleProject } from '@/test/projects';
import { ProjectProvider } from './ProjectProvider';

vi.mock('@/core/audio/decode', async (original) => ({ ...(await original()), decodeSong: vi.fn() }));
vi.mock('@/core/project/practiceFile', () => ({
  FILE_ENDING: '.counterpoint',
  openPracticeFile: vi.fn(),
  savePracticeFile: vi.fn(() => new Blob()),
}));
vi.mock('@/shared/download', () => ({ download: vi.fn() }));

const { melody, grid, backing: recorded } = sampleProject();
const backing = recorded!;
const source: Source = {
  title: 'Winter Song',
  fileName: 'Winter Song.mp3',
  load: async () => new ArrayBuffer(1),
};

/** A library in memory. */
function fakeLibrary(...songs: Project[]) {
  const kept = new Map(songs.map((song) => [song.id, song]));
  return {
    kept,
    list: vi.fn<Library['list']>(async () =>
      [...kept.values()].map(({ id, title }) => ({ id, title, duration: 1, changes: 0, changedAt: 0, bytes: 0 })),
    ),
    open: vi.fn<Library['open']>(async (id) => kept.get(id)),
    save: vi.fn<Library['save']>(async (song) => void kept.set(song.id, song)),
    rename: vi.fn<Library['rename']>(async (id, title) => void kept.set(id, { ...kept.get(id)!, title })),
    remove: vi.fn<Library['remove']>(async (id) => void kept.delete(id)),
    sounds: vi.fn<Library['sounds']>(async () => undefined),
    shrink: vi.fn<Library['shrink']>(async () => false),
  };
}

/** An engine that waits for the test to say what happens. */
function setUp(library = fakeLibrary()) {
  const engine = {} as {
    update: (u: Update) => void;
    finish: (a: Analysis) => void;
    fail: (e: Error) => void;
    signal: AbortSignal;
    options?: { allowSlow?: boolean };
  };
  const analyse: Engine['analyse'] = (_audio, update, signal, options) =>
    new Promise((finish, fail) => {
      Object.assign(engine, { update, finish, fail, signal, options });
      signal.addEventListener('abort', () => fail(signal.reason));
    });
  const engineLike: Engine = { speed: async () => 'slow', analyse };
  const reading = {} as {
    update: (u: SheetUpdate) => void;
    finish: (r: SheetReading) => void;
    fail: (e: Error) => void;
    signal: AbortSignal;
    files: File[];
  };
  const reader: SheetReader = {
    read: (files, update, signal) =>
      new Promise((finish, fail) => {
        Object.assign(reading, { update, finish, fail, signal, files });
        signal.addEventListener('abort', () => fail(signal.reason));
      }),
  };
  let store!: ProjectStore;
  const Page = () => {
    store = useProjectStore();
    return null;
  };
  const router = createMemoryRouter([
    {
      path: '*',
      element: (
        <ProjectProvider engine={engineLike} reader={reader} library={library}>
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
    reading,
    library,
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
  const { begin, engine, library, store, path } = setUp();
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
  const { id } = store().open!.project;
  expect(path()).toBe(`/songs/${id}/review`);
  expect(library.kept.get(id)).toMatchObject({ title: 'Winter Song' });
  expect(store().saving).toBe('saved');
  expect(store().job).toBeUndefined();
  expect(store().open).toMatchObject({
    project: { title: 'Winter Song', duration: 2, settings: { difficulty: 'Beginner' } },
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

test('keeps the slow way when trying again', async () => {
  const { engine, store } = setUp();
  expect(await store().speed()).toBe('slow');
  const slow = { ...source, allowSlow: true };
  await act(async () => void store().process(slow));
  expect(engine.options).toEqual({ allowSlow: true });
  await act(async () => engine.fail(new EngineError('download')));
  expect(store().problem).toEqual({ reason: 'download', retry: slow });
  expect(store().problem?.retry?.allowSlow).toBe(true);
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

test('opens a file straight into practice, and keeps it', async () => {
  vi.mocked(openPracticeFile).mockResolvedValue(sampleProject());
  const { library, store, path } = setUp();
  await act(() => store().openFile(new File([], 'a.counterpoint')));
  expect(path()).toBe('/songs/winter/practice');
  expect(store().open).toMatchObject({ project: { title: 'Winter Song' } });
  expect(library.kept.has('winter')).toBe(true);
});

test('stays on import when a practice file cannot be opened', async () => {
  vi.mocked(openPracticeFile).mockRejectedValue(new EngineError('not-practice'));
  const { store, path } = setUp();
  await act(() => store().openFile(new File([], 'a.counterpoint')));
  expect(path()).toBe('/');
  expect(store().problem).toEqual({ reason: 'not-practice' });
});

test('rewrites the score for a new difficulty, but not for other settings', async () => {
  vi.mocked(openPracticeFile).mockResolvedValue(sampleProject());
  const { store } = setUp();
  await act(() => store().openFile(new File([], 'a.counterpoint')));
  const { score } = store().open!;
  act(() => store().changeSettings({ accompaniment: 'none' }));
  expect(store().open!.project.settings).toEqual({ difficulty: 'Beginner', accompaniment: 'none', position: 0 });
  expect(store().open!.score).toBe(score);
  act(() => store().changeSettings({ difficulty: 'Expert' }));
  expect(store().open!.score).not.toBe(score);
});

test('saves the open song to the computer', async () => {
  const { store } = setUp(fakeLibrary(sampleProject()));
  await act(async () => store().saveFile());
  expect(download).not.toHaveBeenCalled();
  await act(() => store().openSong('winter'));
  await act(async () => store().saveFile());
  expect(download).toHaveBeenCalledWith('winter-song.counterpoint', expect.any(Blob));
  expect(savePracticeFile).toHaveBeenLastCalledWith(store().open!.project, undefined);
});

test('saves the recordings to the computer as the browser keeps them', async () => {
  const library = fakeLibrary(sampleProject());
  const { store } = setUp(library);
  await act(() => store().openSong('winter'));
  const sounds = { original: new ArrayBuffer(3) };
  library.sounds.mockResolvedValue(sounds);
  await act(async () => store().saveFile());
  expect(savePracticeFile).toHaveBeenLastCalledWith(store().open!.project, sounds);
});

test('still saves the song to the computer when the storage of the browser is blocked', async () => {
  const library = fakeLibrary(sampleProject());
  const { store } = setUp(library);
  await act(() => store().openSong('winter'));
  library.sounds.mockRejectedValue(new Error('blocked'));
  vi.mocked(download).mockClear();
  await act(async () => store().saveFile());
  expect(download).toHaveBeenCalledOnce();
  expect(savePracticeFile).toHaveBeenLastCalledWith(store().open!.project, undefined);
});

test('opens a saved song without saving it again', async () => {
  const { library, store } = setUp(fakeLibrary(sampleProject()));
  await act(async () => void (await Promise.all([store().openSong('winter'), store().openSong('winter')])));
  expect(store().open!.project.title).toBe('Winter Song');
  expect(library.open).toHaveBeenCalledOnce();
  expect(library.save).not.toHaveBeenCalled();
  expect(closingWarns()).toBe(false);
});

test.each([async () => undefined, async () => Promise.reject(new Error('blocked'))])(
  'goes to the songs when one cannot be found',
  async (open) => {
    const library = fakeLibrary();
    library.open.mockImplementation(open);
    const { router, store, path } = setUp(library);
    await act(() => router.navigate('/songs/gone/edit'));
    await act(() => store().openSong('gone'));
    expect(path()).toBe('/songs');
    expect(store().problem).toEqual({ reason: 'song-not-found' });
  },
);

test('shows only the last song asked for', async () => {
  const library = fakeLibrary(sampleProject({ id: 'a' }), sampleProject({ id: 'b' }));
  let finishA!: () => void;
  library.open.mockImplementationOnce(
    () => new Promise((resolve) => (finishA = () => resolve(sampleProject({ id: 'a' })))),
  );
  const { store } = setUp(library);
  act(() => void store().openSong('a'));
  await act(() => store().openSong('b'));
  await act(async () => finishA());
  expect(store().open!.project.id).toBe('b');
});

test('changes, undoes, redoes and resets one difficulty, saving each step', async () => {
  const { library, store } = setUp(fakeLibrary(sampleProject()));
  await act(() => store().openSong('winter'));
  const count = () => store().open!.score.notes.length;
  const all = count();
  act(() => store().undo());
  expect(library.save).not.toHaveBeenCalled();

  await act(async () => store().changeScore(remove(store().open!.score, store().open!.score.notes[0]).score));
  expect(store().open).toMatchObject({ changes: 1, canUndo: true, canRedo: false });
  expect(count()).toBe(all - 1);
  expect(store().open!.musicXml).toContain('<rest/>');
  expect(library.kept.get('winter')!.edits?.Beginner?.present?.changes).toBe(1);

  act(() => store().changeSettings({ difficulty: 'Intermediate' }));
  expect(store().open).toMatchObject({ changes: 0, canUndo: false });
  act(() => store().changeSettings({ difficulty: 'Beginner' }));
  act(() => store().undo());
  expect(store().open).toMatchObject({ changes: 0, canUndo: false, canRedo: true });
  expect(count()).toBe(all);
  act(() => store().redo());
  expect(count()).toBe(all - 1);
  await act(async () => store().resetScore());
  expect(store().open).toMatchObject({ changes: 0, canUndo: true });
  expect(count()).toBe(all);
});

test('lists, renames and deletes songs, including the open one', async () => {
  const { store } = setUp(fakeLibrary(sampleProject({ id: 'a' }), sampleProject({ id: 'b' })));
  await act(() => store().openSong('a'));
  await act(() => store().readSongs());
  expect(store().songs).toHaveLength(2);
  await act(() => store().renameSong('a', 'Slow'));
  expect(store().songs![0].title).toBe('Slow');
  expect(store().open!.project.title).toBe('Slow');
  await act(() => store().deleteSong('b'));
  expect(store().open).toBeDefined();
  await act(() => store().deleteSong('a'));
  expect(store().songs).toEqual([]);
  expect(store().open).toBeUndefined();
});

test('warns while a song is not saved, and tries again after another is deleted', async () => {
  const library = fakeLibrary(sampleProject({ id: 'old' }));
  library.save.mockRejectedValueOnce(new DOMException('', 'QuotaExceededError'));
  vi.mocked(openPracticeFile).mockResolvedValue(sampleProject());
  const { store, begin, path } = setUp(library);
  await act(() => store().openFile(new File([], 'a.counterpoint')));
  expect(store().saving).toBe('no-space');
  expect(closingWarns()).toBe(true);

  // Starting another song would lose this one.
  vi.stubGlobal('confirm', () => false);
  await begin();
  await act(() => store().openFile(new File([], 'b.counterpoint')));
  expect(path()).toBe('/songs/winter/practice');
  vi.unstubAllGlobals();

  await act(() => store().deleteSong('old'));
  expect(store().saving).toBe('saved');
  expect(store().songs!.map((s) => s.id)).toEqual(['winter']);
});

test('rearranges the recordings only when asked, and only when the cuts change', async () => {
  const side = () => new Float32Array(44100 * 16).fill(0.5);
  const song = sampleProject({ original: { left: side(), right: side() }, backing: { left: side(), right: side() } });
  const { store } = setUp(fakeLibrary(song));
  await act(() => store().openSong('winter'));
  const change = (score: Partial<Score>) => act(() => store().changeScore({ ...store().open!.score, ...score }));
  change({ signs: { 0: ['repeat-end'] } });
  expect(store().open).toMatchObject({ leavesRecording: true, performance: { duration: 16 } });
  expect(store().open!.tracks.backing).toBe(song.backing);

  act(() => store().changeSettings({ followScore: true }));
  expect(store().open!.performance.duration).toBe(18);
  const { tracks } = store().open!;
  expect(tracks.backing?.left).toHaveLength(44100 * 18);
  expect(tracks.backing).toBe(tracks.backing);

  change({ notes: store().open!.score.notes.slice(1) });
  expect(store().open!.tracks).toBe(tracks);
  change({ signs: {} });
  expect(store().open!.tracks.backing).toBe(song.backing);
});

const sheet = (fileName: string, file: () => ArrayBuffer): Source => ({
  title: fileName.replace(/\.\w+$/, ''),
  fileName,
  load: async () => file(),
});

test('opens sheet music straight on review, without processing', async () => {
  const { store, path, library } = setUp();
  await act(() => store().process(sheet('ode-to-joy.musicxml', () => odeToJoy())));
  expect(store().problem).toBeUndefined();
  const open = store().open!;
  expect(path()).toBe(`/songs/${open.project.id}/review`);
  expect(store().job).toBeUndefined();
  expect(open).toMatchObject({ fromSheet: true, project: { title: 'Ode to Joy', fileName: 'ode-to-joy.musicxml' } });
  expect(open.score.notes).toHaveLength(62);
  expect(open.tracks.original).toBeUndefined();
  expect(open.tracks.backing?.left.length).toBeGreaterThan(0);
  expect(decodeSong).not.toHaveBeenCalled();
  expect(library.kept.get(open.project.id)?.sheet?.notes).toHaveLength(62);
});

test('changes and undoes a song from sheet music like any other', async () => {
  const { store } = setUp();
  await act(() => store().process(sheet('ode-to-joy.musicxml', () => odeToJoy(true))));
  const first = store().open!.score;
  act(() => store().changeScore(remove(first, first.notes[0]).score));
  expect(store().open).toMatchObject({ changes: 1, canUndo: true });
  expect(store().open!.score.notes).toHaveLength(61);
  act(() => store().undo());
  expect(store().open!.score).toEqual(first);
});

test('says when sheet music has no notes', async () => {
  const empty = musicXml({ parts: [{ name: 'Violin', measures: [note(null, 4)] }] });
  const { store, path } = setUp();
  await act(() => store().process(sheet('empty.musicxml', () => bytes(empty))));
  expect(path()).toBe('/');
  expect(store().problem).toEqual({ reason: 'no-music', retry: undefined });
});

const pdf = (): Source => ({
  title: 'Ode',
  fileName: 'ode.pdf',
  files: [new File(['%PDF-'], 'ode.pdf')],
  load: async () => new ArrayBuffer(0),
});
const odeXml = () => new TextDecoder().decode(odeToJoy());

test('explains a page that was closed while a score was being made', async () => {
  sessionStorage.setItem('making-a-score', 'yes');
  const { store } = setUp();
  expect(store().problem?.reason).toBe('closed');
  // Reloading now is no longer a surprise.
  expect(sessionStorage).toHaveLength(0);
});

test('notes that a score is being made, until it is done', async () => {
  const { begin, engine, store } = setUp();
  expect(store().problem).toBeUndefined();
  await begin();
  expect(sessionStorage).toHaveLength(1);
  await act(async () => engine.fail(new EngineError('no-melody')));
  expect(sessionStorage).toHaveLength(0);
});

test('reads a PDF on the reading screen, then opens it on review', async () => {
  const { store, path, reading } = setUp();
  await act(async () => void store().process(pdf()));
  expect(path()).toBe('/processing');
  expect(store().job).toMatchObject({ sheet: true, progress: { step: 'readingTools', fraction: 0 } });
  expect(reading.files.map((f) => f.name)).toEqual(['ode.pdf']);
  act(() => reading.update({ step: 'tools', done: 50, total: 100 }));
  expect(store().job!.progress).toEqual({ step: 'readingTools', fraction: 0.5 });
  act(() => reading.update({ step: 'pages', done: 1, total: 2 }));
  expect(store().job!.progress).toEqual({ step: 'pages', fraction: 0.5, pages: 2 });
  expect(store().job!.log.map((l) => l.id)).toEqual(['log.readingTools', 'log.openedSheet']);
  await act(async () => reading.finish({ musicXml: odeXml(), hardToRead: false }));
  expect(path()).toMatch(/^\/songs\/.+\/review$/);
  expect(store().open).toMatchObject({ fromSheet: true, project: { fileName: 'ode.pdf' } });
  expect(store().job).toBeUndefined();
});

test('warns after reading when a page is hard to read, and opens it when asked', async () => {
  const { store, path, reading } = setUp();
  await act(async () => void store().process(pdf()));
  await act(async () => reading.finish({ musicXml: odeXml(), hardToRead: true }));
  expect(path()).toBe('/');
  expect(store().hardToRead).toBe('ode.pdf');
  expect(store().open).toBeUndefined();
  await act(async () => store().readAnyway());
  expect(path()).toMatch(/^\/songs\/.+\/review$/);
  expect(store().hardToRead).toBeUndefined();
});

test('says when no music is found in a PDF', async () => {
  const { store, path, reading } = setUp();
  await act(async () => void store().process(pdf()));
  await act(async () => reading.fail(new EngineError('no-music')));
  expect(path()).toBe('/');
  expect(store().problem).toEqual({ reason: 'no-music', retry: undefined, sheet: true });
});

test('stops reading when the reading screen is left', async () => {
  const { store, router, reading } = setUp();
  await act(async () => void store().process(pdf()));
  await act(() => router.navigate('/'));
  expect(reading.signal.aborted).toBe(true);
  expect(store()).toMatchObject({ job: undefined, problem: undefined });
});

test('shows that reading has started before the first page is done', async () => {
  const { store, reading } = setUp();
  await act(async () => void store().process(pdf()));
  act(() => reading.update({ step: 'pages', done: 0, total: 0 }));
  expect(store().job!.progress).toEqual({ step: 'pages', fraction: 0 });
  expect(store().job!.log.map((l) => l.id)).toEqual(['log.readingTools']);
});

test('opens a violin part alone without a backing', async () => {
  const { store, reading } = setUp();
  await act(async () => void store().process(pdf()));
  const violin = new TextDecoder().decode(odeToJoy(true));
  await act(async () => reading.finish({ musicXml: violin, hardToRead: false }));
  expect(store().open).toMatchObject({ fromSheet: true });
  expect(store().open!.tracks.backing).toBeUndefined();
});

test('forgets a piece that is hard to read when something else is chosen', async () => {
  const { store, reading } = setUp();
  const waitOnIt = async () => {
    await act(async () => void store().process(pdf()));
    await act(async () => reading.finish({ musicXml: odeXml(), hardToRead: true }));
    expect(store().hardToRead).toBe('ode.pdf');
  };
  await waitOnIt();
  await act(() => store().process(sheet('broken.musicxml', () => new ArrayBuffer(3))));
  expect(store().hardToRead).toBeUndefined();
  expect(store().problem).toMatchObject({ reason: 'unreadable' });
  await waitOnIt();
  vi.mocked(openPracticeFile).mockRejectedValueOnce(new EngineError('not-practice'));
  await act(() => store().openFile(new File(['x'], 'a.counterpoint')));
  expect(store().hardToRead).toBeUndefined();
  await waitOnIt();
  await act(() => store().openSong('missing'));
  expect(store().hardToRead).toBeUndefined();
});

test('asks before a piece that is hard to read replaces a song that is not saved', async () => {
  const library = fakeLibrary();
  library.save.mockRejectedValueOnce(new DOMException('', 'QuotaExceededError'));
  vi.mocked(openPracticeFile).mockResolvedValueOnce(sampleProject());
  const { store, reading } = setUp(library);
  await act(() => store().openFile(new File([], 'a.counterpoint')));
  expect(store().saving).toBe('no-space');
  const before = store().open!.project.id;
  vi.stubGlobal('confirm', () => true);
  await act(async () => void store().process(pdf()));
  await act(async () => reading.finish({ musicXml: odeXml(), hardToRead: true }));
  vi.stubGlobal('confirm', () => false);
  act(() => store().readAnyway());
  expect(store().open!.project.id).toBe(before);
  expect(store().hardToRead).toBe('ode.pdf');
  vi.unstubAllGlobals();
});
