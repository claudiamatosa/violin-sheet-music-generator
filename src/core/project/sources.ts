import { withoutExtension } from '@/core/audio/formats';
import { EngineError } from '@/core/engine/types';

/** More than ten minutes at studio quality. Anything larger could use up the computer's memory before its length is known. */
const LARGEST_FILE = 500_000_000;

/** Somewhere a song can be read from, and read again after a failure. */
export interface Source {
  title: string;
  fileName: string;
  load: (signal: AbortSignal) => Promise<ArrayBuffer>;
}

export const fromFile = (file: File): Source => ({
  title: withoutExtension(file.name),
  fileName: file.name,
  load: async () => {
    if (file.size > LARGEST_FILE) throw new EngineError('too-long');
    return file.arrayBuffer();
  },
});
