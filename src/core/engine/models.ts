import { EngineError } from './types';

const CACHE = 'counterpart-models-v1';

// These follow each repository's main branch. A file of a different size is rejected, so update `bytes` if one changes.
export const MODELS = {
  separation: {
    url: 'https://huggingface.co/timcsy/demucs-web-onnx/resolve/main/htdemucs_embedded.onnx',
    bytes: 180_534_758,
  },
  beats: {
    url: 'https://huggingface.co/openmirlab/beat-this-onnx/resolve/main/beat_this_final0.onnx',
    bytes: 83_164_295,
  },
};

/** Downloads a model once and keeps it in the browser for later visits. */
export async function loadModel(model: { url: string; bytes: number }, onBytes: (n: number) => void) {
  const cache = await caches.open(CACHE).catch(() => undefined);
  const stored = await cache?.match(model.url);
  if (stored) {
    onBytes(model.bytes);
    return stored.arrayBuffer();
  }

  const bytes = new Uint8Array(model.bytes);
  let received = 0;
  try {
    const response = await fetch(model.url);
    if (!response.ok || !response.body) throw new Error(`Status ${response.status}`);
    const reader = response.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes.set(value, received);
      received += value.length;
      onBytes(received);
    }
    if (received !== model.bytes) throw new Error(`Expected ${model.bytes} bytes, got ${received}`);
  } catch (error) {
    throw new EngineError('download', String(error));
  }
  // A full disk only means downloading again next time.
  await cache?.put(model.url, new Response(bytes)).catch(() => undefined);
  return bytes.buffer;
}
