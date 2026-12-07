import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { loadModel } from './models';

const model = { url: 'https://models.test/a.onnx', bytes: 4 };
const stored = new Map<string, Response>();
const answer = (body: BodyInit | null, status = 200) => {
  const fetch = vi.fn(async () => new Response(body, { status }));
  vi.stubGlobal('fetch', fetch);
  return fetch;
};

beforeEach(() => {
  stored.clear();
  vi.stubGlobal('caches', {
    open: async () => ({
      match: async (url: string) => stored.get(url)?.clone(),
      put: async (url: string, response: Response) => void stored.set(url, response),
    }),
  });
});
afterEach(() => vi.unstubAllGlobals());

test('downloads a model once and keeps it', async () => {
  const fetch = answer(new Uint8Array([1, 2, 3, 4]));
  const progress = vi.fn();
  expect([...new Uint8Array(await loadModel(model, progress))]).toEqual([1, 2, 3, 4]);
  expect(progress).toHaveBeenLastCalledWith(4);
  expect([...new Uint8Array(await loadModel(model, progress))]).toEqual([1, 2, 3, 4]);
  expect(fetch).toHaveBeenCalledTimes(1);
});

test.each([
  ['the server refuses', () => answer(null, 404)],
  ['the file is cut short', () => answer(new Uint8Array(3))],
  ['the file is larger than expected', () => answer(new Uint8Array(5))],
  ['there is no connection', () => vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline')))],
])('reports a failed download, and keeps nothing, when %s', async (_, setUp) => {
  setUp();
  await expect(loadModel(model, () => {})).rejects.toMatchObject({ reason: 'download' });
  expect(stored.size).toBe(0);
});

test.each([
  ['storage is blocked', { open: () => Promise.reject(new Error('blocked')) }],
  [
    'the disk is full',
    { open: async () => ({ match: async () => undefined, put: () => Promise.reject(new Error('full')) }) },
  ],
])('still works when %s', async (_, caches) => {
  vi.stubGlobal('caches', caches);
  answer(new Uint8Array(4));
  await expect(loadModel(model, () => {})).resolves.toHaveProperty('byteLength', 4);
});
