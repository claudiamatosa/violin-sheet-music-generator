import { createReader, MODELS, type Model, ReadError, type ReadErrorKind } from '@claudiamatosa/homr-web';
import { EngineError, type FailureReason } from '@/core/engine/types';
import { loadSheetModel } from './models';
import type { SheetReader } from './types';

const REASONS: Record<ReadErrorKind, FailureReason> = {
  'no-music': 'no-music',
  unreadable: 'unreadable',
  'too-large': 'too-large',
  model: 'reading-download',
  memory: 'failed',
};

interface Parts {
  createReader: typeof createReader;
  loadModel: (model: Model, onBytes: (received: number) => void) => Promise<ArrayBuffer>;
  models: readonly Model[];
}

/** A sheet reader made of homr-web and the model download; the parts are given in tests. */
export function makeSheetReader({ createReader, loadModel, models }: Parts): SheetReader {
  const total = models.reduce((sum, m) => sum + m.bytes, 0);
  return {
    async read(files, onUpdate, signal) {
      let finished = 0;
      const reader = await createReader({
        // The models are fetched by a worker: the page itself may only contact its own site.
        loadModel: async (model) => {
          signal.throwIfAborted();
          const bytes = await loadModel(model, (received) =>
            onUpdate({ step: 'tools', done: finished + received, total }),
          );
          finished += model.bytes;
          return bytes;
        },
        onProgress: ({ step, done, total: pages }) => {
          if (step === 'pages') onUpdate({ step, done, total: pages });
        },
        assets: new URL('pdfjs/', document.baseURI),
      }).catch((error) => {
        throw error instanceof ReadError ? new EngineError(REASONS[error.kind], error.message) : error;
      });
      try {
        signal.throwIfAborted();
        const { musicXml, warnings } = await reader.read(files, { signal });
        return { musicXml, hardToRead: warnings.some((w) => w.kind === 'low-resolution') };
      } catch (error) {
        if (error instanceof ReadError) throw new EngineError(REASONS[error.kind], error.message);
        throw error;
      } finally {
        // Ending homr-web's worker is what gives back the memory of its models.
        reader.close();
      }
    },
  };
}

export const browserSheetReader = makeSheetReader({ createReader, loadModel: loadSheetModel, models: MODELS });
