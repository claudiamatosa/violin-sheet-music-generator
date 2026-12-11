import { EngineError } from './types';

/** Whether the browser gives a graphics card to compute on. Brave and Firefox on Linux often give none, or refuse. */
export async function hasWebGpu(gpu?: { requestAdapter(): Promise<unknown> }): Promise<boolean> {
  try {
    return Boolean(await gpu?.requestAdapter());
  } catch {
    return false;
  }
}

/**
 * Where the beat model runs: on the graphics card, or also on the processor when the person chose to wait.
 * Without either, scores can't be made.
 */
export function beatProviders(fast: boolean, allowSlow: boolean): ('webgpu' | 'wasm')[] {
  if (fast) return ['webgpu'];
  if (allowSlow) return ['webgpu', 'wasm'];
  throw new EngineError('unsupported');
}
