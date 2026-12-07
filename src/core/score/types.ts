/** A sung note, timed in seconds. */
export interface SungNote {
  start: number;
  end: number;
  midi: number;
}

/** A written note. Positions and lengths are in sixteenths from the first bar line. */
export interface WrittenNote {
  start: number;
  length: number;
  midi: number;
}

export interface BeatGrid {
  /** Every beat in seconds, starting on the first bar line. */
  beats: number[];
  beatsPerBar: number;
  bpm: number;
}

export interface Key {
  /** Pitch class of the home note, 0 for C. */
  tonic: number;
  minor: boolean;
  fifths: number;
  /** Pitch classes in the scale. */
  scale: number[];
}

export type Difficulty = 'Beginner' | 'Intermediate' | 'Expert';

export interface Score {
  notes: WrittenNote[];
  key: Key;
  beatsPerBar: number;
  bpm: number;
  measures: number;
}
