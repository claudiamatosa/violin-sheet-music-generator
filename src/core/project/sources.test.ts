import { afterEach, expect, test, vi } from 'vitest';
import { SUGGESTED_SONGS } from '@/core/songs/suggestions';
import { fromFile, fromSong } from './sources';

const [song] = SUGGESTED_SONGS;
const { signal } = new AbortController();
afterEach(() => vi.unstubAllGlobals());

test('names a song after its file', async () => {
  const bytes = new ArrayBuffer(3);
  const file = Object.assign(new File([], 'My Song.M4A'), { arrayBuffer: async () => bytes });
  const source = fromFile(file);
  expect(source).toMatchObject({ title: 'My Song', fileName: 'My Song.M4A' });
  expect(source.credit).toBeUndefined();
  expect(await source.load(signal)).toBe(bytes);
});

test('keeps the credit of a song from the finder', () => {
  const { artist, licence, licenceUrl, sourceUrl } = song;
  expect(fromSong(song)).toMatchObject({
    title: song.title,
    fileName: `${song.title}.mp3`,
    credit: { artist, licence, licenceUrl, sourceUrl },
  });
});

test('downloads a song from the finder', async () => {
  const fetch = vi.fn(async () => new Response(new Uint8Array(5)));
  vi.stubGlobal('fetch', fetch);
  expect((await fromSong(song).load(signal)).byteLength).toBe(5);
  expect(fetch).toHaveBeenCalledWith(song.audioUrl, { signal });
});

test.each([
  ['refused', async () => new Response(null, { status: 403 })],
  ['cut off', () => Promise.reject(new TypeError('offline'))],
])('says when the download is %s', async (_, fetch) => {
  vi.stubGlobal('fetch', fetch);
  await expect(fromSong(song).load(signal)).rejects.toMatchObject({ reason: 'song-download' });
});
