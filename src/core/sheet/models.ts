import type { Model } from '@claudiamatosa/homr-web';
import { EngineError } from '@/core/engine/types';
import type { ModelReply } from './modelWorker';

/** The bytes of a model for reading sheet music, downloaded once and then read from the cache, through a worker. */
export const loadSheetModel = (model: Model, onBytes: (received: number) => void): Promise<ArrayBuffer> =>
  new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./modelWorker.ts', import.meta.url), { type: 'module' });
    worker.onerror = (event) => {
      worker.terminate();
      reject(new EngineError('download', event.message));
    };
    worker.onmessage = ({ data }: MessageEvent<ModelReply>) => {
      if (data.type === 'bytes') return onBytes(data.received);
      worker.terminate();
      if (data.type === 'done') resolve(data.bytes);
      else reject(new EngineError(data.reason, data.detail));
    };
    worker.postMessage({ name: model.name });
  });
