import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { decodeSound } from '@/core/audio/opus';
import { decodeOwnWav } from '@/core/audio/wav';
import { remove } from '@/core/score/edit';
import { sampleOpen, sampleProject, sheetProject } from '@/test/projects';
import { record } from './history';
import { browserLibrary } from './library';

vi.mock('@/core/audio/opus', async (original) => ({ ...(await original()), decodeSound: vi.fn() }));
beforeEach(() => {
  vi.mocked(decodeSound).mockImplementation(async (bytes) => decodeOwnWav(bytes));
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

describe('compressed recordings', () => {
  /** Stands for a compressed recording: the library only looks at how it begins. */
  const ogg = (length: number) => new TextEncoder().encode('OggS'.padEnd(length, '.')).buffer as ArrayBuffer;
  const bytesOf = async (id: string) => (await browserLibrary().list()).find((song) => song.id === id)?.bytes;
  beforeEach(() => {
    vi.mocked(decodeSound).mockImplementation(async (bytes) => {
      const v = bytes[0] === 'O'.charCodeAt(0) ? bytes.length / 100 : 0;
      return v ? { left: new Float32Array([v]), right: new Float32Array([v]) } : decodeOwnWav(bytes);
    });
  });

  test('take the place of WAV, one at a time, and the size follows', async () => {
    const library = browserLibrary();
    await library.save(sampleProject({ id: 'a' }));
    expect(await bytesOf('a')).toBe(152);
    expect(await library.shrink('a', { original: ogg(10) })).toBe(true);
    expect(await bytesOf('a')).toBe(86);
    const half = (await library.open('a'))!;
    expect(half.original?.left[0]).toBeCloseTo(0.1);
    expect(half.backing?.left[7]).toBeCloseTo(0.25, 3);
    await library.shrink('a', { backing: ogg(20) });
    expect(await bytesOf('a')).toBe(30);
    expect((await library.open('a'))!.backing?.left[0]).toBeCloseTo(0.2);
    // A later change to the song keeps the size and the recordings.
    await library.save({ ...half, title: 'Changed' });
    expect(await bytesOf('a')).toBe(30);
    const sounds = (await library.sounds('a'))!;
    expect([sounds.original?.byteLength, sounds.backing?.byteLength]).toEqual([10, 20]);
  });

  test('never replace one that is compressed already, as from another tab', async () => {
    const library = browserLibrary();
    await library.save(sampleProject({ id: 'a' }));
    await library.shrink('a', { original: ogg(10) });
    expect(await browserLibrary().shrink('a', { original: ogg(12) })).toBe(false);
    expect((await library.sounds('a'))!.original?.byteLength).toBe(10);
  });

  test('do not bring back a deleted song, or add a recording the song does not have', async () => {
    const library = browserLibrary();
    await library.save(sampleProject({ id: 'a' }));
    await library.remove('a');
    expect(await library.shrink('a', { original: ogg(10) })).toBe(false);
    expect(await library.list()).toEqual([]);
    expect(await library.sounds('a')).toBeUndefined();
    await library.save(sheetProject({ piano: false }, { id: 'violin' }));
    expect(await library.shrink('violin', { backing: ogg(10) })).toBe(false);
    expect((await library.open('violin'))!.backing).toBeUndefined();
  });

  test('leave the WAV when the browser has no room', async () => {
    const library = browserLibrary();
    await library.save(sampleProject({ id: 'a' }));
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });
    await expect(library.shrink('a', { original: ogg(10) })).rejects.toThrow('Full');
    expect((await library.open('a'))!.original?.left[0]).toBeCloseTo(0.5, 3);
    expect(await bytesOf('a')).toBe(152);
  });

  test('are kept as they come from a file', async () => {
    const library = browserLibrary();
    const song = sampleProject({ id: 'a', compressed: { original: ogg(10), backing: ogg(20) } });
    await library.save(song);
    expect(await bytesOf('a')).toBe(30);
    const opened = (await library.open('a'))!;
    expect(opened.original?.left[0]).toBeCloseTo(0.1);
    expect(opened).not.toHaveProperty('compressed');
  });

  test('are out of sight for an older version of the app, which would play them as noise', async () => {
    const library = browserLibrary();
    await library.save(sampleProject({ id: 'a' }));
    await library.shrink('a', { original: ogg(10), backing: ogg(20) });
    const kept = await new Promise<Record<string, unknown>>((resolve) => {
      const request = indexedDB.open('counterpart', 1);
      request.onsuccess = () => {
        const get = request.result.transaction('audio').objectStore('audio').get('a');
        get.onsuccess = () => resolve(get.result);
      };
    });
    expect(kept.original).toBeUndefined();
    expect(kept.backing).toBeUndefined();
  });
});

test('keeps recordings too large for one value apart, as Chrome takes at most 133 MB in each', async () => {
  vi.restoreAllMocks();
  const { put } = IDBObjectStore.prototype;
  const sizeOf = (value: unknown): number =>
    value instanceof ArrayBuffer
      ? value.byteLength
      : value && typeof value === 'object'
        ? Object.values(value).reduce((sum: number, v) => sum + sizeOf(v), 0)
        : 0;
  vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, ...args) {
    if (sizeOf(args[0]) > 133_000_000) throw new DOMException('too large', 'UnknownError');
    return put.apply(this, args);
  });
  // Seven minutes.
  const side = new Float32Array(7 * 60 * 44_100).fill(0.5);
  const long = { left: side, right: side };
  const library = browserLibrary();
  await library.save(sampleProject({ id: 'a', original: long, backing: long }));
  const bytes = 2 * (44 + side.length * 4);
  expect((await library.list())[0].bytes).toBe(bytes);
  const kept = (await library.sounds('a'))!;
  expect([kept.original?.byteLength, kept.backing?.byteLength]).toEqual([bytes / 2, bytes / 2]);

  const ogg = new TextEncoder().encode('OggS......').buffer as ArrayBuffer;
  await library.shrink('a', { original: ogg });
  expect((await library.list())[0].bytes).toBe(bytes / 2 + 10);
  expect((await library.sounds('a'))!.backing?.byteLength).toBe(bytes / 2);
  await library.shrink('a', { backing: ogg });
  expect((await library.list())[0].bytes).toBe(20);
  expect((await library.sounds('a'))!.backing?.byteLength).toBe(10);

  await library.save(sampleProject({ id: 'b', original: long, backing: long }));
  await library.remove('a');
  await library.remove('b');
  const left = await new Promise((resolve) => {
    const request = indexedDB.open('counterpart', 1);
    request.onsuccess = () => {
      const keys = request.result.transaction('audio').objectStore('audio').getAllKeys();
      keys.onsuccess = () => resolve(keys.result);
    };
  });
  expect(left).toEqual([]);
}, 30_000);
