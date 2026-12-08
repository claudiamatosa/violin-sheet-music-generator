import { afterEach, expect, test, vi } from 'vitest';
import { browserEngine } from './browserEngine';

class FakeWorker {
  static last: FakeWorker;
  onmessage?: (event: { data: unknown }) => void;
  onerror?: (event: { message: string }) => void;
  terminate = vi.fn();
  postMessage = vi.fn();
  constructor() {
    FakeWorker.last = this;
  }
}
const audio = { left: new Float32Array(1), right: new Float32Array(1) };
const start = (signal = new AbortController().signal) => {
  vi.stubGlobal('Worker', FakeWorker);
  const updates: unknown[] = [];
  const result = browserEngine.analyse(audio, (u) => updates.push(u), signal);
  return { result, updates, worker: FakeWorker.last };
};
afterEach(() => vi.unstubAllGlobals());

test('passes progress on and stops the worker when it fails', async () => {
  const { result, updates, worker } = start();
  worker.onmessage!({ data: { type: 'update', update: { step: 'notes', fraction: 0.5 } } });
  worker.onmessage!({ data: { type: 'failed', reason: 'no-melody', detail: '' } });
  await expect(result).rejects.toMatchObject({ reason: 'no-melody' });
  expect(updates).toEqual([{ step: 'notes', fraction: 0.5 }]);
  expect(worker.terminate).toHaveBeenCalled();
});

test('stops the worker as soon as it is cancelled', async () => {
  const controller = new AbortController();
  const { result, worker } = start(controller.signal);
  controller.abort();
  await expect(result).rejects.toThrow();
  expect(worker.terminate).toHaveBeenCalled();
});

test('reports a worker that crashes', async () => {
  const { result, worker } = start();
  worker.onerror!({ message: 'boom' });
  await expect(result).rejects.toMatchObject({ reason: 'failed' });
});

test('hands over the song and returns what the worker found', async () => {
  const { result, worker } = start();
  expect(worker.postMessage).toHaveBeenCalledWith({
    audio,
    pitchModelUrl: expect.stringContaining('basic-pitch/model.json'),
  });
  const analysis = { melody: [], grid: {}, backing: audio };
  worker.onmessage!({ data: { type: 'done', analysis } });
  await expect(result).resolves.toBe(analysis);
  expect(worker.terminate).toHaveBeenCalled();
});

test('lets go of a finished worker, even if the signal is used later', async () => {
  const controller = new AbortController();
  const { result, worker } = start(controller.signal);
  worker.onmessage!({ data: { type: 'done', analysis: {} } });
  await result;
  controller.abort();
  expect(worker.terminate).toHaveBeenCalledOnce();
});
