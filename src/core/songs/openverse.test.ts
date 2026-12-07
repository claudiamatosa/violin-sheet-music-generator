import { afterEach, expect, test, vi } from 'vitest';
import { searchSongs } from './openverse';

const track = (over: object = {}) => ({
  id: 'a1',
  title: 'Winter Song',
  creator: 'Vitne',
  duration: 224000,
  license: 'by-sa',
  license_version: '3.0',
  license_url: 'https://creativecommons.org/licenses/by-sa/3.0/',
  url: 'https://audio.test/a1.mp3',
  foreign_landing_url: 'https://www.jamendo.com/track/1',
  tags: [{ name: 'vocal' }],
  ...over,
});
const reply = (results: object[], pages = 1, status = 200) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify({ results, page_count: pages }), { status })),
  );

afterEach(() => vi.unstubAllGlobals());

test('describes a song with its artist, length, licence and source', async () => {
  reply([track()]);
  const { songs } = await searchSongs('winter');
  expect(songs).toEqual([
    {
      id: 'a1',
      title: 'Winter Song',
      artist: 'Vitne',
      seconds: 224,
      licence: 'CC BY-SA',
      licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
      audioUrl: 'https://audio.test/a1.mp3',
      sourceUrl: 'https://www.jamendo.com/track/1',
    },
  ]);
});

test('leaves out songs without singing', async () => {
  reply([track(), track({ id: 'b', tags: [{ name: 'instrumental' }] }), track({ id: 'c', tags: null })]);
  expect((await searchSongs('winter')).songs.map((s) => s.id)).toEqual(['a1']);
});

test('leaves out songs whose licence forbids arrangements', async () => {
  reply([track({ license: 'by-nd' }), track({ id: 'ok' })]);
  expect((await searchSongs('winter')).songs.map((s) => s.id)).toEqual(['ok']);
});

test('leaves out recordings too long to process', async () => {
  reply([track({ duration: 1_200_000 })]);
  expect((await searchSongs('winter')).songs).toEqual([]);
});

test('says whether there are more pages', async () => {
  reply([track()], 3);
  expect((await searchSongs('winter', 2)).hasMore).toBe(true);
  expect((await searchSongs('winter', 3)).hasMore).toBe(false);
});

test('fails when the library is unavailable', async () => {
  reply([], 0, 503);
  await expect(searchSongs('winter')).rejects.toThrow();
});

test('copes with a public domain song that has no artist or length', async () => {
  reply([track({ license: 'cc0', creator: null, duration: null })]);
  expect((await searchSongs('winter')).songs[0]).toMatchObject({ licence: 'CC0', artist: '', seconds: 0 });
});
