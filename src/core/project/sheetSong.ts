import { renderPiano } from '@/core/audio/render';
import { SAMPLE_RATE } from '@/core/audio/types';
import type { SheetMusic } from '@/core/score/readMusicXml';
import { secondsAt } from '@/core/score/rhythm';
import type { BeatGrid, Score } from '@/core/score/types';
import type { Project } from './types';

/** Time for the last notes to ring after the final bar line, in seconds. */
const RING = 2;

/** Beats at a steady tempo, one more than the score needs so its last bar line has a time. */
export function evenGrid({ measures, beatsPerBar, bpm }: Score): BeatGrid {
  return { beats: Array.from({ length: measures * beatsPerBar + 1 }, (_, i) => (i * 60) / bpm), beatsPerBar, bpm };
}

/** A song from sheet music: the violin part as written, and the piano part as its backing. */
export function sheetSong(music: SheetMusic, source: { title: string; fileName: string }): Project {
  const grid = evenGrid(music.score);
  const duration = grid.beats.at(-1)! + RING;
  const notes = music.piano.map((n) => ({
    start: secondsAt(grid, n.start),
    end: secondsAt(grid, n.start + n.length),
    midi: n.midi,
  }));
  const piano = notes.length > 0 ? renderPiano(notes, duration, SAMPLE_RATE) : undefined;
  return {
    id: crypto.randomUUID(),
    title: music.title ?? source.title,
    fileName: source.fileName,
    duration,
    melody: [],
    grid,
    sheet: music.score,
    ...(piano && { backing: { left: piano, right: piano } }),
    settings: { difficulty: 'Beginner', accompaniment: piano ? 'backing-metronome' : 'metronome', position: 0 },
  };
}
