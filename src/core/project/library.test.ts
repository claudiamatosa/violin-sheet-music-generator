import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, expect, test, vi } from 'vitest';
import { remove } from '@/core/score/edit';
import { sampleOpen, sampleProject, sheetProject } from '@/test/projects';
import { record } from './history';
import { browserLibrary } from './library';

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});

const { score } = sampleOpen();
const edits = { Beginner: record(undefined, remove(score, score.notes[0]).score) };

test('keeps a song with its audio, settings and changes', async () => {
  const library = browserLibrary();
  const project = sampleProject({ id: 'a', edits });
  await library.save(project);
  // A new visit to the page.
  const opened = (await browserLibrary().open('a'))!;
  expect({ ...opened, original: 0, backing: 0 }).toEqual({ ...project, original: 0, backing: 0 });
  expect(opened.original?.left[0]).toBeCloseTo(0.5, 3);
  expect(opened.backing?.right[7]).toBeCloseTo(0.25, 3);
});

test('lists songs with the latest first', async () => {
  const library = browserLibrary();
  const clock = vi.spyOn(Date, 'now').mockReturnValue(1000);
  await library.save(sampleProject({ id: 'a', title: 'First' }));
  clock.mockReturnValue(2000);
  await library.save(sampleProject({ id: 'b', title: 'Second' }));
  clock.mockReturnValue(3000);
  await library.save(sampleProject({ id: 'a', title: 'First', edits }));
  clock.mockRestore();
  expect(await library.list()).toEqual([
    { id: 'a', title: 'First', duration: 16, changes: 1, changedAt: 3000, bytes: 152 },
    { id: 'b', title: 'Second', duration: 16, changes: 0, changedAt: 2000, bytes: 152 },
  ]);
});

test('renames and deletes songs', async () => {
  const library = browserLibrary();
  await library.save(sampleProject({ id: 'a' }));
  await library.save(sampleProject({ id: 'b' }));
  await library.rename('a', 'Slow version');
  expect((await library.open('a'))!.title).toBe('Slow version');
  await library.remove('b');
  expect(await library.open('b')).toBeUndefined();
  expect((await library.list()).map((s) => s.id)).toEqual(['a']);
  await library.rename('gone', 'Nothing');
  expect(await library.list()).toHaveLength(1);
});

test('reports when the browser has no room', async () => {
  const library = browserLibrary();
  const full = new DOMException('Full', 'QuotaExceededError');
  vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(() => {
    throw full;
  });
  await expect(library.save(sampleProject({ id: 'a' }))).rejects.toBe(full);
  expect(await library.list()).toEqual([]);
});

test('works again after a browser refuses to open its storage', async () => {
  const library = browserLibrary();
  vi.spyOn(indexedDB, 'open').mockImplementationOnce(() => {
    throw new DOMException('Blocked', 'SecurityError');
  });
  await expect(library.list()).rejects.toThrow('Blocked');
  expect(await library.list()).toEqual([]);
});

test('keeps songs from sheet music, with only the recordings they have', async () => {
  const library = browserLibrary();
  await library.save(sheetProject({ piano: true }, { id: 'piano' }));
  await library.save(sheetProject({ piano: false }, { id: 'violin' }));
  const piano = (await browserLibrary().open('piano'))!;
  const violin = (await browserLibrary().open('violin'))!;
  expect(piano.original).toBeUndefined();
  expect(piano.backing?.right[7]).toBeCloseTo(0.25, 3);
  expect(piano.sheet?.notes.length).toBeGreaterThan(0);
  expect(violin.backing).toBeUndefined();
  const sizes = Object.fromEntries((await library.list()).map((song) => [song.id, song.bytes]));
  expect(sizes).toEqual({ piano: 76, violin: 0 });
});

test('converts songs saved before scores counted in ticks', async () => {
  const library = browserLibrary();
  await library.save(sheetProject({}, { id: 'old' }));
  const store = await new Promise<IDBDatabase>((resolve) => {
    const request = indexedDB.open('counterpart', 1);
    request.onsuccess = () => resolve(request.result);
  });
  const song = await new Promise<Record<string, unknown> & { sheet: { notes: { start: number; length: number }[] } }>(
    (resolve) => {
      const request = store.transaction('songs').objectStore('songs').get('old');
      request.onsuccess = () => resolve(request.result);
    },
  );
  expect(song.ticks).toBe(true);
  const { ticks: _, ...older } = song;
  const { meters: __, ...sheet } = older.sheet as typeof song.sheet & { meters: unknown };
  const inSixteenths = {
    ...older,
    sheet: {
      ...sheet,
      beatsPerBar: 4,
      notes: song.sheet.notes.map((n) => ({ ...n, start: n.start / 240, length: n.length / 240 })),
    },
  };
  await new Promise((resolve) => {
    const transaction = store.transaction('songs', 'readwrite');
    transaction.objectStore('songs').put(inSixteenths);
    transaction.oncomplete = resolve;
  });
  store.close();
  expect((await browserLibrary().open('old'))?.sheet).toEqual(sheetProject().sheet);
});

test('chooses the metronome when a kept song asks for a backing it does not have', async () => {
  const library = browserLibrary();
  const { backing: _, ...project } = sheetProject();
  const alone = { ...project, id: 'alone' };
  await library.save({ ...alone, settings: { ...alone.settings, accompaniment: 'backing' } });
  expect((await library.open('alone'))!.settings.accompaniment).toBe('metronome');
  await library.save(sampleProject({ id: 'both', settings: { ...alone.settings, accompaniment: 'original' } }));
  expect((await library.open('both'))!.settings.accompaniment).toBe('original');
});
