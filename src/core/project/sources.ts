import { ACCEPTED_AUDIO, isAudioFile, withoutExtension } from '@/core/audio/formats';
import { EngineError } from '@/core/engine/types';
import { ACCEPTED_SHEET_MUSIC, isSheetMusic } from '@/core/score/readMusicXml';

/** More than ten minutes at studio quality. Anything larger could use up the computer's memory before its length is known. */
const LARGEST_FILE = 500_000_000;

/** Somewhere a song can be read from, and read again after a failure. */
export interface Source {
  title: string;
  fileName: string;
  load: (signal: AbortSignal) => Promise<ArrayBuffer>;
  /** The person chose to make the score on the processor, without WebGPU. */
  allowSlow?: boolean;
}

/** For the `accept` attribute of a file input: recordings and sheet music. */
export const ACCEPTED_FILES = `${ACCEPTED_AUDIO},${ACCEPTED_SHEET_MUSIC}`;

/** Whether a new song can start from this file. */
export const isAcceptedFile = (name: string) => isAudioFile(name) || isSheetMusic(name);

export const fromFile = (file: File): Source => ({
  title: withoutExtension(file.name).replace(/\.(musicxml|xml|mxl)$/i, ''),
  fileName: file.name,
  load: async () => {
    if (file.size > LARGEST_FILE) throw new EngineError('too-long');
    return file.arrayBuffer();
  },
});
