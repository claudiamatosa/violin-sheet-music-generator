import { EngineError } from './types';

const PREFIX = 'counterpart-models';
const CACHE = `${PREFIX}-v1`;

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

interface Model {
  url: string;
  bytes: number;
}

/**
 * Makes sure a model is in the browser, downloading it once. Returns how to read it, which works one time.
 * Reading later keeps a large model out of memory until it is needed.
 */
export async function prepareModel(model: Model, onBytes: (n: number) => void): Promise<() => Promise<ArrayBuffer>> {
  const cache = await caches.open(CACHE).catch(() => undefined);
  const read = async () => (await cache?.match(model.url))?.arrayBuffer();
  const readStored = async () => {
    const bytes = await read();
    if (!bytes) throw new EngineError('download', 'The stored model has gone');
    return bytes;
  };
  if (await cache?.match(model.url)) {
    onBytes(model.bytes);
    return readStored;
  }

  let bytes: Uint8Array<ArrayBuffer> | undefined = await download(model, onBytes);
  // A full disk only means downloading again next time.
  const isStored = await cache?.put(model.url, new Response(bytes)).then(
    () => true,
    () => false,
  );
  if (isStored) {
    bytes = undefined;
    return readStored;
  }
  return async () => {
    const { buffer } = bytes!;
    bytes = undefined;
    return buffer;
  };
}

async function download(model: Model, onBytes: (n: number) => void) {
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
  return bytes;
}

/** Deletes models that this version of the app no longer uses. */
export async function removeOldModels() {
  const current = new Set(Object.values(MODELS).map(({ url }) => url));
  for (const name of await caches.keys()) {
    if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
  }
  if (!(await caches.has(CACHE))) return;
  const cache = await caches.open(CACHE);
  for (const request of await cache.keys()) if (!current.has(request.url)) await cache.delete(request);
}

/** The space the models take in this browser. */
export async function storedModelBytes() {
  if (!(await caches.has(CACHE))) return 0;
  const urls = new Set((await (await caches.open(CACHE)).keys()).map(({ url }) => url));
  return Object.values(MODELS).reduce((sum, { url, bytes }) => sum + (urls.has(url) ? bytes : 0), 0);
}

/** Deletes every model. They download again for the next song. Says whether there was anything to delete. */
export const removeModels = async () => caches.delete(CACHE);
