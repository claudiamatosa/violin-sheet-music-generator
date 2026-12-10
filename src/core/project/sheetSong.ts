import { pianoSounds, renderPiano } from '@/core/audio/render';
import { SAMPLE_RATE } from '@/core/audio/types';
import { EngineError } from '@/core/engine/types';
import { firstBeatsPerBar, totalLength } from '@/core/score/bars';
import type { SheetMusic } from '@/core/score/readMusicXml';
import { secondsAt } from '@/core/score/rhythm';
import { TICKS_PER_QUARTER } from '@/core/score/ticks';
import type { BeatGrid, Score } from '@/core/score/types';
import { readSheet } from './readDetails';
import type { Project } from './types';

/** Time for the last notes to ring after the final bar line, in seconds. */
const RING = 2;
/** The most piano sound a song may have, adding up every note, in seconds: ten notes at once for ten minutes. */
const MOST_PIANO = 6000;

/** Beats at a steady tempo, one more than the score needs so its last bar line has a time. */
export function evenGrid(score: Score): BeatGrid {
  const quarters = totalLength(score) / TICKS_PER_QUARTER;
  return {
    beats: Array.from({ length: Math.ceil(quarters) + 1 }, (_, i) => (i * 60) / score.bpm),
    // Saved songs have a whole number of beats to a bar, 1 to 16. The clicks come from the time signatures.
    beatsPerBar: Math.max(1, Math.min(16, Math.round(firstBeatsPerBar(score)))),
    bpm: score.bpm,
  };
}

/** A song from sheet music: the violin part as written, and the piano part as its backing. */
export function sheetSong(music: SheetMusic, source: { title: string; fileName: string }): Project {
  // What the app opens now it must open again once saved, so it passes the same checks as a saved song.
  try {
    readSheet(JSON.parse(JSON.stringify(music.score)));
  } catch (error) {
    throw new EngineError('unreadable', String(error));
  }
  const grid = evenGrid(music.score);
  const duration = grid.beats.at(-1)! + RING;
  const notes = music.piano.map((n) => ({
    start: secondsAt(grid, n.start),
    end: secondsAt(grid, n.start + n.length),
    midi: n.midi,
  }));
  // The backing takes as long to work out as its notes sound, so a file cannot ask for hours of it.
  if (notes.reduce((sum, note) => sum + pianoSounds(note), 0) > MOST_PIANO) throw new EngineError('too-long');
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
    // The piano is played from the score, so it follows repeats, endings and holds from the start.
    settings: {
      difficulty: 'Beginner',
      accompaniment: piano ? 'backing-metronome' : 'metronome',
      position: 0,
      followScore: true,
    },
  };
}
