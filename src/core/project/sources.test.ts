import { expect, test } from 'vitest';
import { fromFile } from './sources';

test('names a song after its file', async () => {
  const bytes = new ArrayBuffer(3);
  const file = Object.assign(new File([], 'My Song.M4A'), { arrayBuffer: async () => bytes });
  const source = fromFile(file);
  expect(source).toMatchObject({ title: 'My Song', fileName: 'My Song.M4A' });
  expect(await source.load(new AbortController().signal)).toBe(bytes);
});

test('does not read a file that is far too big', async () => {
  const file = Object.defineProperty(new File([], 'film.wav'), 'size', { value: 2e9 });
  await expect(fromFile(file).load(new AbortController().signal)).rejects.toMatchObject({ reason: 'too-long' });
});
