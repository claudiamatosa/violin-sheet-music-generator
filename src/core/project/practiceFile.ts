import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { LONGEST_SAVED } from '@/core/audio/decode';
import { decodeSound, isCompressed } from '@/core/audio/opus';
import { SAMPLE_RATE, type Stereo } from '@/core/audio/types';
import { decodeOwnWav, encodeWav } from '@/core/audio/wav';
import { EngineError } from '@/core/engine/types';
import { withOwnAccompaniment } from './accompaniment';
import { inTicks } from './inTicks';
import { type Details, readDetails } from './readDetails';
import type { Project, Recordings } from './types';

/** What saved songs are called. The app had another name at first, and its files still open. */
export const FILE_ENDING = '.counterpoint';
export const ACCEPTED_FILES = `${FILE_ENDING},.counterpart`;

/**
 * Version 2 added changes to the score. Version 3 added songs from sheet music, which can lack recordings. Version 4
 * counts in ticks. Version 5 added compressed recordings.
 */
const VERSION = 5;

/** The most each part can take when unpacked. A small file can unpack to more than a computer's memory. */
const WAV_BYTES = 44 + (LONGEST_SAVED + 1) * SAMPLE_RATE * 4;
/** Three times what ten minutes take, as the size depends on the sound. */
const OPUS_BYTES = 40_000_000;
const LARGEST: Record<string, number> = {
  'project.json': 64_000_000,
  'original.wav': WAV_BYTES,
  'backing.wav': WAV_BYTES,
  'original.opus': OPUS_BYTES,
  'backing.opus': OPUS_BYTES,
};
const LARGEST_FILE = Object.values(LARGEST).reduce((sum, bytes) => sum + bytes);

/** `sounds` are the recordings as the browser keeps them. The compressed ones are copied, never compressed again. */
export function savePracticeFile(project: Project, sounds: Recordings = project.compressed ?? {}): Blob {
  const { id: _, original, backing, compressed: __, ...details } = project;
  const recording = (kind: keyof Recordings, sound?: Stereo) => {
    const kept = sounds[kind];
    if (kept && isCompressed(kept)) return { [`${kind}.opus`]: new Uint8Array(kept) };
    return sound && { [`${kind}.wav`]: new Uint8Array(encodeWav(sound.left, sound.right, SAMPLE_RATE)) };
  };
  const zip = zipSync(
    {
      'project.json': [strToU8(JSON.stringify({ version: VERSION, ticks: true, ...details })), { level: 6 }],
      ...recording('original', original),
      ...recording('backing', backing),
    },
    // Recordings hardly shrink, and trying froze the page for seconds.
    { level: 0 },
  );
  return new Blob([zip as Uint8Array<ArrayBuffer>], { type: 'application/octet-stream' });
}

/**
 * The song joins this browser's library as a new one, even if it was saved from here.
 * The file may come from anyone, so nothing in it is used before it is checked.
 */
export async function openPracticeFile(file: Blob): Promise<Project> {
  if (file.size > LARGEST_FILE) throw new EngineError('not-practice');
  let details: Details;
  const recordings: Pick<Project, 'original' | 'backing'> = {};
  const compressed: Recordings = {};
  try {
    const seen = new Set<string>();
    const files = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: ({ name, originalSize }) => {
        if (!Object.hasOwn(LARGEST, name) || originalSize > LARGEST[name]) return false;
        // Each repeat would take as much memory again.
        if (seen.has(name)) throw new Error(`${name} is there twice`);
        seen.add(name);
        return true;
      },
    });
    const saved = JSON.parse(strFromU8(files['project.json']));
    if (saved.version > VERSION) throw new EngineError('newer-practice');
    // Files before version 4 count in sixteenths.
    details = readDetails(saved.ticks === true ? saved : inTicks(saved));
    // Songs from recordings always have both. Songs from sheet music have no original, and a backing only with a piano.
    for (const kind of ['original', 'backing'] as const) {
      const wav = files[`${kind}.wav`];
      const opus = files[`${kind}.opus`];
      if (wav && opus) throw new Error(`${kind} is there twice`);
      if (!wav && !opus && !details.sheet) throw new Error('Recordings missing');
      if (wav) recordings[kind] = decodeOwnWav(wav);
      if (!opus) continue;
      const file = opus.slice().buffer;
      if (!isCompressed(file)) throw new Error(`${kind} is not Opus`);
      recordings[kind] = await decodeSound(opus);
      compressed[kind] = file;
    }
  } catch (error) {
    throw error instanceof EngineError ? error : new EngineError('not-practice', String(error));
  }
  return withOwnAccompaniment({
    ...details,
    id: crypto.randomUUID(),
    ...recordings,
    ...((compressed.original || compressed.backing) && { compressed }),
  });
}
