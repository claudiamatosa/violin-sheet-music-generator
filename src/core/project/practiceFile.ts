import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { SAMPLE_RATE, type Stereo } from '@/core/audio/types';
import { decodeOwnWav, encodeWav } from '@/core/audio/wav';
import { EngineError } from '@/core/engine/types';
import type { Project } from './types';

/** Version 2 added changes to the score. */
const VERSION = 2;

export function savePracticeFile(project: Project): Blob {
  const { id: _, original, backing, ...details } = project;
  const wav = ({ left, right }: Stereo) => new Uint8Array(encodeWav(left, right, SAMPLE_RATE));
  const zip = zipSync(
    {
      'project.json': [strToU8(JSON.stringify({ version: VERSION, ...details })), { level: 6 }],
      'original.wav': wav(original),
      'backing.wav': wav(backing),
    },
    // Recordings hardly shrink, and trying froze the page for seconds.
    { level: 0 },
  );
  return new Blob([zip as Uint8Array<ArrayBuffer>], { type: 'application/octet-stream' });
}

/** The song joins this browser's library as a new one, even if it was saved from here. */
export async function openPracticeFile(file: Blob): Promise<Project> {
  let files: Record<string, Uint8Array>;
  let details: Omit<Project, 'id' | 'original' | 'backing'> & { version: number };
  try {
    files = unzipSync(new Uint8Array(await file.arrayBuffer()));
    details = JSON.parse(strFromU8(files['project.json']));
  } catch {
    throw new EngineError('not-practice');
  }
  const { version, ...rest } = details;
  if (version > VERSION) throw new EngineError('newer-practice');
  if (!files['original.wav'] || !files['backing.wav']) throw new EngineError('not-practice');
  return {
    ...rest,
    id: crypto.randomUUID(),
    original: decodeOwnWav(files['original.wav']),
    backing: decodeOwnWav(files['backing.wav']),
  };
}
