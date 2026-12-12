import { ReadError } from '@claudiamatosa/homr-web';
import { expect, test, vi } from 'vitest';
import { makeSheetReader } from './browserSheetReader';
import type { SheetUpdate } from './types';

const files = [new File(['%PDF-'], 'tune.pdf')];
const result = (warnings: unknown[] = []) => ({ musicXml: '<score-partwise/>', pages: [], warnings });

/** A homr-web whose reader does what the test says, and remembers being closed. */
function fake(read: (onProgress: (p: { step: 'pages'; done: number; total: number }) => void) => Promise<unknown>) {
  const close = vi.fn();
  const createReader = vi.fn(
    async (options: { loadModel(m: { bytes: number }): Promise<ArrayBuffer>; onProgress?(p: unknown): void }) => {
      await options.loadModel({ bytes: 10 } as never);
      await options.loadModel({ bytes: 30 } as never);
      return { read: () => read((p) => options.onProgress?.(p)), close };
    },
  );
  const loadModel = vi.fn(async (model: { bytes: number }, onBytes: (n: number) => void) => {
    onBytes(model.bytes);
    return new ArrayBuffer(1);
  });
  return {
    reader: makeSheetReader({
      createReader: createReader as never,
      loadModel: loadModel as never,
      models: [{ bytes: 10 }, { bytes: 30 }] as never,
    }),
    close,
  };
}

test('reports model bytes and pages as progress', async () => {
  const { reader } = fake(async (progress) => {
    progress({ step: 'pages', done: 1, total: 2 });
    return result();
  });
  const updates: SheetUpdate[] = [];
  await reader.read(files, (u) => updates.push(u), new AbortController().signal);
  expect(updates).toEqual([
    { step: 'tools', done: 10, total: 40 },
    { step: 'tools', done: 40, total: 40 },
    // Reading has started; how many pages there are is known after the first.
    { step: 'pages', done: 0, total: 0 },
    { step: 'pages', done: 1, total: 2 },
  ]);
});

test('says a piece is hard to read when a page is low-resolution', async () => {
  const low = fake(async () => result([{ kind: 'low-resolution', file: 1, page: 1, staffSpace: 7 }]));
  expect(await low.reader.read(files, () => {}, new AbortController().signal)).toEqual({
    musicXml: '<score-partwise/>',
    hardToRead: true,
  });
  const fine = fake(async () => result([{ kind: 'empty-page', file: 1, page: 2 }]));
  expect((await fine.reader.read(files, () => {}, new AbortController().signal)).hardToRead).toBe(false);
});

test.each([
  ['no-music', 'no-music'],
  ['unreadable', 'unreadable'],
  ['too-large', 'too-large'],
  ['model', 'reading-download'],
  ['memory', 'failed'],
] as const)('maps homr-web’s %s to %s', async (kind, reason) => {
  const { reader, close } = fake(async () => {
    throw new ReadError(kind, 'x');
  });
  await expect(reader.read(files, () => {}, new AbortController().signal)).rejects.toMatchObject({ reason });
  expect(close).toHaveBeenCalled();
});

test('closes the reader after a read, and lets a stop through as it is', async () => {
  const done = fake(async () => result());
  await done.reader.read(files, () => {}, new AbortController().signal);
  expect(done.close).toHaveBeenCalled();
  const controller = new AbortController();
  const stopped = fake(async () => {
    controller.abort();
    throw controller.signal.reason;
  });
  await expect(stopped.reader.read(files, () => {}, controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
  expect(stopped.close).toHaveBeenCalled();
});

test('passes the stop on to the model download', async () => {
  const controller = new AbortController();
  const loadModel = vi.fn(async (_model: unknown, _onBytes: unknown, signal: AbortSignal) => {
    controller.abort();
    signal.throwIfAborted();
    return new ArrayBuffer(1);
  });
  const createReader = async (options: { loadModel(m: unknown): Promise<ArrayBuffer> }) =>
    options.loadModel({ bytes: 1 });
  const reader = makeSheetReader({ createReader: createReader as never, loadModel: loadModel as never, models: [] });
  await expect(reader.read(files, () => {}, controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
  expect(loadModel).toHaveBeenCalledWith(expect.anything(), expect.anything(), controller.signal);
});

test('refuses files that are too large before downloading anything', async () => {
  const createReader = vi.fn();
  const reader = makeSheetReader({ createReader, loadModel: vi.fn(), models: [] });
  const large = new File(['%PDF-'], 'large.pdf');
  Object.defineProperty(large, 'size', { value: 300 * 1024 ** 2 });
  const many = Array.from({ length: 201 }, (_, i) => new File(['x'], `${i}.png`));
  for (const tooMuch of [[large], many])
    await expect(reader.read(tooMuch, () => {}, new AbortController().signal)).rejects.toMatchObject({
      reason: 'too-large',
    });
  expect(createReader).not.toHaveBeenCalled();
});
