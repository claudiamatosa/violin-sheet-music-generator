import { LONGEST_SAVED, MAX_SECONDS } from '@/core/audio/decode';
import { BRIGHTEST, VOLUMES, type Volumes, WARMEST } from '@/core/audio/sound';
import { barFinder, totalLength } from '@/core/score/bars';
import { endOf } from '@/core/score/items';
import { DIFFICULTIES, makeScore } from '@/core/score/score';
import { FASTEST, SLOWEST } from '@/core/score/tempo';
import type {
  Alter,
  Finger,
  Grace,
  Key,
  Loudness,
  Mark,
  MeasureSign,
  Meter,
  Score,
  Span,
  SungNote,
  Tuplet,
  WrittenNote,
  WrittenRest,
} from '@/core/score/types';
import type { ScoreHistory } from './history';
import type { Accompaniment, Project } from './types';

export type Details = Omit<Project, 'id' | 'original' | 'backing'>;

const MOST_NOTES = 20_000;
const MOST_MEASURES = 3000;
const MOST_STEPS = 1000;
/** Grace notes before one note. */
const MOST_GRACES = 8;
const LONGEST_NAME = 500;
/** The shortest time between beats, in seconds. The work a score takes depends on how many fit in the song. */
const SHORTEST_BEAT = 0.01;

const MARKS: Mark[] = [
  'hold',
  'breath',
  'break',
  'staccato',
  'tenuto',
  'accent',
  'down-bow',
  'up-bow',
  'trill',
  'pizz',
  'arco',
];
const LOUDNESSES: Loudness[] = ['pp', 'p', 'mp', 'mf', 'f', 'ff'];
const SPANS: Span[] = ['slur', 'crescendo', 'diminuendo'];
const FINGERS: Finger[] = [0, 1, 2, 3, 4];
const ALTERS: Alter[] = [-1, 0, 1];
const ACCOMPANIMENTS: Accompaniment[] = ['none', 'original', 'backing', 'backing-metronome', 'metronome'];
const SIGNS: MeasureSign[] = [
  'repeat-start',
  'repeat-end',
  'ending-1',
  'ending-2',
  'double-bar',
  'final-bar',
  'segno',
  'coda',
  'to-coda',
  'fine',
  'dc',
  'ds',
  'dc-al-fine',
  'dc-al-coda',
  'ds-al-fine',
  'ds-al-coda',
];

/**
 * Copies a song out of a file that anyone could have made. Throws unless every part is something the app could have
 * written, because a bad value would be saved with the song and break it on every visit.
 */
export function readDetails(value: unknown): Details {
  const song = record(value);
  const settings = record(song.settings);
  const beats = list(song.grid && record(song.grid).beats, MOST_NOTES, (beat) => number(beat, -60, 2 * MAX_SECONDS));
  check(beats.length > 1 && beats.every((beat, i) => i === 0 || beat - beats[i - 1] >= SHORTEST_BEAT), 'beats');
  const grid = {
    beats,
    beatsPerBar: whole(record(song.grid).beatsPerBar, 1, 16),
    bpm: number(record(song.grid).bpm, 1, 6000),
  };
  const melody = list(song.melody, MOST_NOTES, readSungNote);
  const sheet = song.sheet === undefined ? undefined : readSheet(song.sheet);
  check(melody.length > 0 || sheet !== undefined, 'melody');

  return {
    title: text(song.title),
    fileName: text(song.fileName),
    duration: number(song.duration, 0, LONGEST_SAVED),
    melody,
    grid,
    settings: {
      difficulty: oneOf(DIFFICULTIES, settings.difficulty),
      accompaniment: oneOf(ACCOMPANIMENTS, settings.accompaniment),
      position: number(settings.position, 0, 10 * MAX_SECONDS),
      ...(settings.followScore !== undefined && { followScore: settings.followScore === true }),
      ...(settings.speed !== undefined && { speed: number(settings.speed, SLOWEST, FASTEST) }),
      ...(settings.beatMarker !== undefined && { beatMarker: settings.beatMarker === true }),
      ...(settings.volumes !== undefined && { volumes: readVolumes(settings.volumes) }),
      ...(settings.tone !== undefined && { tone: whole(settings.tone, WARMEST, BRIGHTEST) }),
    },
    ...(sheet && { sheet }),
    ...readEdits(song.edits, (difficulty) => {
      const score = sheet ?? makeScore(melody, grid, difficulty);
      check(score.measures <= MOST_MEASURES, 'measures');
      return score;
    }),
  };
}

function readVolumes(value: unknown): Partial<Volumes> {
  const volumes = record(value);
  const known = (Object.keys(VOLUMES) as (keyof Volumes)[]).filter((sound) => volumes[sound] !== undefined);
  return Object.fromEntries(known.map((sound) => [sound, whole(volumes[sound], 0, 100)]));
}

/** The violin part of a song from sheet music, which the app read from a file and will draw and play. */
export function readSheet(value: unknown): Score {
  const sheet = record(value);
  const measures = whole(sheet.measures, 1, MOST_MEASURES);
  const meters = readMeters(sheet.meters, measures);
  const length = totalLength({ meters, measures });
  const notes = list(sheet.notes, MOST_NOTES, (note) => readNote(note, length));
  const rests =
    sheet.rests === undefined ? undefined : list(sheet.rests, MOST_NOTES, (rest) => readPlace(rest, length));
  checkSpacing([...notes, ...(rests ?? [])]);
  const tuplets = sheet.tuplets === undefined ? undefined : readTuplets(sheet.tuplets, { meters, measures });
  return {
    notes,
    ...(rests && { rests }),
    ...(tuplets && { tuplets }),
    ...(sheet.signs !== undefined && { signs: readSigns(sheet.signs) }),
    key: readKey(sheet.key),
    meters,
    bpm: number(sheet.bpm, 1, 6000),
    measures,
  };
}

const BEAT_TYPES = [1, 2, 4, 8, 16, 32] as const;

/** Time signatures, sorted, the first at the first measure. */
function readMeters(value: unknown, measures: number): Meter[] {
  const meters = list(value, MOST_MEASURES, (item) => {
    const meter = record(item);
    return {
      measure: whole(meter.measure, 0, measures - 1),
      beats: whole(meter.beats, 1, 32),
      beatType: oneOf(BEAT_TYPES, meter.beatType),
    };
  });
  check(meters[0]?.measure === 0, 'first meter');
  check(
    meters.every((m, i) => i === 0 || m.measure > meters[i - 1].measure),
    'meter order',
  );
  return meters;
}

/** Tuplets in order, each inside one bar, with a sensible ratio. */
function readTuplets(value: unknown, bars: Pick<Score, 'meters' | 'measures'>): Tuplet[] {
  const length = totalLength(bars);
  const measureAt = barFinder(bars);
  const tuplets = list(value, MOST_NOTES, (item) => {
    const tuplet = record(item);
    const start = whole(tuplet.start, 0, length - 1);
    const end = whole(tuplet.end, start + 1, length);
    check(measureAt(start) === measureAt(end - 1), 'tuplet across a bar line');
    return { start, end, actual: whole(tuplet.actual, 2, 16), normal: whole(tuplet.normal, 1, 16) };
  });
  check(
    tuplets.every((t, i) => i === 0 || t.start >= tuplets[i - 1].end),
    'tuplet order',
  );
  return tuplets;
}

function readKey(value: unknown): Key {
  const key = record(value);
  return {
    tonic: whole(key.tonic, 0, 11),
    minor: oneOf([true, false], key.minor),
    fifths: whole(key.fifths, -7, 7),
    scale: list(key.scale, 12, (pitch) => whole(pitch, 0, 11)),
  };
}

/** Notes and rests may touch but never overlap. */
function checkSpacing(places: { start: number; length: number }[]) {
  const items = [...places].sort((a, b) => a.start - b.start);
  check(
    items.every((item, i) => i === 0 || item.start >= endOf(items[i - 1])),
    'overlap',
  );
}

function readSungNote(value: unknown): SungNote {
  const note = record(value);
  const start = number(note.start, -1, MAX_SECONDS + 1);
  return { start, end: number(note.end, start, MAX_SECONDS + 60), midi: whole(note.midi, 0, 127) };
}

function readEdits(
  value: unknown,
  barsAt: (difficulty: (typeof DIFFICULTIES)[number]) => Pick<Score, 'meters' | 'measures'>,
) {
  // Every difficulty can be chosen later, so each must give a score of a reasonable size.
  const bars = new Map(DIFFICULTIES.map((difficulty) => [difficulty, barsAt(difficulty)]));
  if (value === undefined) return {};
  const edits: Details['edits'] = {};
  for (const [key, history] of Object.entries(record(value))) {
    const difficulty = oneOf(DIFFICULTIES, key);
    edits[difficulty] = readHistory(history, bars.get(difficulty)!);
  }
  return { edits };
}

function readHistory(value: unknown, bars: Pick<Score, 'meters' | 'measures'>): ScoreHistory {
  const length = totalLength(bars);
  const history = record(value);
  const readVersion = (version: unknown) => {
    if (version === null) return null;
    const { notes, rests, signs, tuplets, changes } = record(version);
    const written = {
      notes: list(notes, MOST_NOTES, (note) => readNote(note, length)),
      ...(tuplets !== undefined && { tuplets: readTuplets(tuplets, bars) }),
      ...(rests !== undefined && { rests: list(rests, MOST_NOTES, (rest) => readPlace(rest, length)) }),
      ...(signs !== undefined && { signs: readSigns(signs) }),
      changes: whole(changes, 0, 1e9),
    };
    checkSpacing([...written.notes, ...(written.rests ?? [])]);
    return written;
  };
  return {
    past: list(history.past, MOST_STEPS, readVersion),
    present: readVersion(history.present),
    future: list(history.future, MOST_STEPS, readVersion),
  };
}

function readPlace(value: unknown, length: number): WrittenRest {
  const item = record(value);
  const place = { start: whole(item.start, 0, length), length: whole(item.length, 1, length) };
  check(endOf(place) <= length, 'place');
  return {
    ...place,
    ...(item.marks !== undefined && { marks: list(item.marks, MARKS.length, (mark) => oneOf(MARKS, mark)) }),
  };
}

function readNote(value: unknown, length: number): WrittenNote {
  const { midi, alter, tied, finger, loudness, spans, graces } = record(value);
  return {
    ...readPlace(value, length),
    midi: whole(midi, 0, 127),
    ...(graces !== undefined && { graces: list(graces, MOST_GRACES, readGrace) }),
    ...(alter !== undefined && { alter: oneOf(ALTERS, alter) }),
    ...(tied !== undefined && { tied: tied === true }),
    ...(finger !== undefined && { finger: oneOf(FINGERS, finger) }),
    ...(loudness !== undefined && { loudness: oneOf(LOUDNESSES, loudness) }),
    ...(spans !== undefined && {
      spans: Object.fromEntries(
        Object.entries(record(spans)).map(([span, end]) => [oneOf(SPANS, span), whole(end, 0, length)]),
      ),
    }),
  };
}

function readGrace(value: unknown): Grace {
  const { midi, alter, slash } = record(value);
  return {
    midi: whole(midi, 0, 127),
    ...(alter !== undefined && { alter: oneOf(ALTERS, alter) }),
    ...(slash !== undefined && { slash: slash === true }),
  };
}

const readSigns = (value: unknown) =>
  Object.fromEntries(
    Object.entries(record(value)).map(([measure, signs]) => [
      whole(Number(measure), 0, MOST_MEASURES),
      list(signs, SIGNS.length, (sign) => oneOf(SIGNS, sign)),
    ]),
  );

function check(isRight: boolean, what: string): asserts isRight {
  if (!isRight) throw new Error(`Unexpected ${what}`);
}

function record(value: unknown) {
  check(typeof value === 'object' && value !== null && !Array.isArray(value), 'value in place of an object');
  return value as Record<string, unknown>;
}

function list<T>(value: unknown, most: number, read: (item: unknown) => T): T[] {
  check(Array.isArray(value) && value.length <= most, 'list');
  return value.map(read);
}

function number(value: unknown, least: number, most: number) {
  check(typeof value === 'number' && value >= least && value <= most, 'number');
  return value;
}

function whole(value: unknown, least: number, most: number) {
  check(Number.isInteger(value), 'number');
  return number(value, least, most);
}

function text(value: unknown) {
  check(typeof value === 'string', 'text');
  return value.slice(0, LONGEST_NAME);
}

function oneOf<T>(choices: readonly T[], value: unknown) {
  check(choices.includes(value as T), 'choice');
  return value as T;
}
