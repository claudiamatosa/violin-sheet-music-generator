/**
 * Downloads one model for reading sheet music, or reads it from the cache, in a worker: the page itself may only
 * contact its own site, and the models are cached where the audio models are.
 */
import type { Model } from '@claudiamatosa/homr-web';
import { prepareModel } from '@/core/engine/models';
import { EngineError, type FailureReason } from '@/core/engine/types';

export type ModelReply =
  | { type: 'bytes'; received: number }
  | { type: 'done'; bytes: ArrayBuffer }
  | { type: 'failed'; reason: FailureReason; detail: string };

const reply = (message: ModelReply, transfer: Transferable[] = []) => self.postMessage(message, { transfer });

self.onmessage = async ({ data }: MessageEvent<{ model: Model }>) => {
  try {
    const read = await prepareModel(data.model, (received) => reply({ type: 'bytes', received }));
    const bytes = await read();
    reply({ type: 'done', bytes }, [bytes]);
  } catch (error) {
    reply({ type: 'failed', reason: error instanceof EngineError ? error.reason : 'download', detail: String(error) });
  }
};
