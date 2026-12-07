import { withoutExtension } from '@/core/audio/formats';

/** Somewhere a song can be read from, and read again after a failure. */
export interface Source {
  title: string;
  fileName: string;
  load: (signal: AbortSignal) => Promise<ArrayBuffer>;
}

export const fromFile = (file: File): Source => ({
  title: withoutExtension(file.name),
  fileName: file.name,
  load: () => file.arrayBuffer(),
});
