/** A sung note, timed in seconds. */
export interface SungNote {
  start: number;
  end: number;
  midi: number;
}

export type Mark =
  | 'hold'
  | 'breath'
  | 'break'
  | 'staccato'
  | 'tenuto'
  | 'accent'
  | 'down-bow'
  | 'up-bow'
  | 'trill'
  | 'pizz'
  | 'arco';

export type Finger = 0 | 1 | 2 | 3 | 4;

export type Loudness = 'pp' | 'p' | 'mp' | 'mf' | 'f' | 'ff';

/** Symbols that cover several notes. */
export type Span = 'slur' | 'crescendo' | 'diminuendo';

/** Flat, natural or sharp. */
export type Alter = -1 | 0 | 1;

/** A note played quickly just before a written note, taking its time from the note before. */
export interface Grace {
  midi: number;
  alter?: Alter;
  /** Played as short as possible: an acciaccatura, drawn with a slash. */
  slash?: boolean;
}

/** A written note. Positions and lengths are in ticks (see ticks.ts) from the first bar line. */
export interface WrittenNote {
  start: number;
  length: number;
  midi: number;
  /** How to spell the pitch, when the key's usual spelling is not wanted. */
  alter?: Alter;
  /** Joined to the next note, which has the same pitch. */
  tied?: boolean;
  marks?: Mark[];
  finger?: Finger;
  loudness?: Loudness;
  /** For each symbol that begins here, the start of the last note it covers. */
  spans?: Partial<Record<Span, number>>;
  /** Grace notes before this one, in the order they are played. */
  graces?: Grace[];
}

/** A rest someone placed. Other silences are written as rests without being listed. */
export interface WrittenRest {
  start: number;
  length: number;
  marks?: Mark[];
}

export type ScoreItem = WrittenNote | WrittenRest;

/** Words at the end of a measure that send the player somewhere else. */
export type Jump = 'to-coda' | 'fine' | 'dc' | 'ds' | 'dc-al-fine' | 'dc-al-coda' | 'ds-al-fine' | 'ds-al-coda';

/** Symbols that belong to a whole measure and say what order to play in. */
export type MeasureSign =
  | 'repeat-start'
  | 'repeat-end'
  | 'ending-1'
  | 'ending-2'
  | 'double-bar'
  | 'final-bar'
  | 'segno'
  | 'coda'
  | Jump;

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

/** A time signature, from a measure on. Measures count from 0. */
export interface Meter {
  measure: number;
  beats: number;
  beatType: 1 | 2 | 4 | 8 | 16 | 32;
}

/** Notes and rests that share out time differently, such as 3 in the time of 2. Never crosses a bar line. */
export interface Tuplet {
  start: number;
  end: number;
  actual: number;
  normal: number;
}

export type Difficulty = 'Beginner' | 'Intermediate' | 'Expert';

export interface Score {
  notes: WrittenNote[];
  rests?: WrittenRest[];
  /** By measure, counted from 0. */
  signs?: Record<number, MeasureSign[]>;
  key: Key;
  /** Sorted, the first at measure 0. */
  meters: Meter[];
  tuplets?: Tuplet[];
  /** Quarter notes a minute. */
  bpm: number;
  measures: number;
}
