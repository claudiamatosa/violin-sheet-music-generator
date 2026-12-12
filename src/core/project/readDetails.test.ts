import { expect, test } from 'vitest';
import { totalLength } from '@/core/score/bars';
import { sampleProject, sheetProject } from '@/test/projects';
import { readDetails } from './readDetails';

const {
  id: _,
  original: _o,
  backing: _b,
  ...details
} = sampleProject({
  settings: {
    difficulty: 'Expert',
    accompaniment: 'metronome',
    position: 12.5,
    followScore: true,
    speed: 0.75,
    beatMarker: false,
    volumes: { violin: 55 },
    tone: -2,
  },
  edits: {
    Expert: {
      past: [null],
      present: {
        notes: [
          {
            start: 0,
            length: 960,
            midi: 64,
            alter: -1,
            tied: true,
            marks: ['hold', 'up-bow'],
            finger: 0,
            loudness: 'mf',
            spans: { slur: 960 },
          },
          { start: 960, length: 960, midi: 64 },
        ],
        rests: [{ start: 1920, length: 1920, marks: ['break'] }],
        signs: { 0: ['repeat-end', 'fine'] },
        changes: 3,
      },
      future: [],
    },
  },
});
/** As it would arrive from a file, with one part replaced. */
const changed = (path: string, value: unknown) => {
  const copy = JSON.parse(JSON.stringify(details));
  const keys = path.split('.');
  const last = keys.pop()!;
  keys.reduce((at, key) => at[key], copy)[last] = value;
  return copy;
};
const NOTE = 'edits.Expert.present.notes.0';

test('keeps everything a real song has', () => {
  expect(readDetails(JSON.parse(JSON.stringify(details)))).toEqual(details);
});

test('opens songs that were never edited', () => {
  expect(readDetails({ ...details, edits: undefined }).edits).toBeUndefined();
  const { followScore: _f, speed: _s, beatMarker: _m, volumes: _v, tone: _t, ...settings } = details.settings;
  expect(readDetails({ ...details, settings }).settings).toEqual(settings);
});

test('leaves out anything it does not know', () => {
  expect(readDetails(changed('extra', 1))).not.toHaveProperty('extra');
  const { volumes } = readDetails(changed('settings.volumes', { metronome: 0, drums: 50 })).settings;
  expect(volumes).toEqual({ metronome: 0 });
});

test('shortens endless names', () => {
  expect(readDetails(changed('title', 'a'.repeat(5000))).title).toHaveLength(500);
});

test.each([
  ['nothing', null],
  ['a list', []],
  ['no title', changed('title', undefined)],
  ['a title that is not text', changed('title', { toString: 1 })],
  ['no melody', changed('melody', [])],
  ['too many notes', changed('melody', new Array(20_001).fill(details.melody[0]))],
  ['a note without a pitch', changed('melody.0.midi', null)],
  ['a note that ends before it starts', changed('melody.0.end', -1)],
  ['an endless song', changed('duration', 1e9)],
  ['one beat', changed('grid.beats', [0])],
  ['beats that go backwards', changed('grid.beats', [0, 2, 1])],
  ['beats so close that the score would never end', changed('grid.beats', [0, 1e-9])],
  ['beats so close that counting them would never end', changed('grid.beats', [0, 1e-300])],
  [
    'a note far beyond the last beat',
    { ...changed('grid.beats', [0, 0.01]), melody: [{ start: 400, end: 401, midi: 60 }], edits: undefined },
  ],
  ['a bar of no beats', changed('grid.beatsPerBar', 0)],
  ['part of a beat in a bar', changed('grid.beatsPerBar', 3.5)],
  ['no speed', changed('grid.bpm', 0)],
  ['an unknown difficulty', changed('settings.difficulty', 'constructor')],
  ['a speed too slow to play', changed('settings.speed', 0.01)],
  ['a speed that is no number', changed('settings.speed', 'fast')],
  ['a volume that is too loud', changed('settings.volumes.violin', 500)],
  ['a volume below silence', changed('settings.volumes.recording', -1)],
  ['part of a percent', changed('settings.volumes.metronome', 52.5)],
  ['a volume that is no number', changed('settings.volumes.violin', 'loud')],
  ['a list of volumes', changed('settings.volumes', [50])],
  ['a tone that is too bright', changed('settings.tone', 99)],
  ['part of a step in tone', changed('settings.tone', 0.5)],
  ['an unknown accompaniment', changed('settings.accompaniment', 'drums')],
  ['edits to an unknown difficulty', changed('edits.Easy', { past: [], present: null, future: [] })],
  ['a history that is not a list', changed('edits.Expert.past', 'x')],
  ['a history that is too long', changed('edits.Expert.past', new Array(1001).fill(null))],
  ['a note between positions', changed(`${NOTE}.start`, 0.5)],
  ['a note of no length', changed(`${NOTE}.length`, 0)],
  ['a note after the last measure', changed(`${NOTE}.start`, 10_000 * 240)],
  ['notes on top of each other', changed('edits.Expert.present.notes.1.start', 2 * 240)],
  ['a rest on top of a note', changed('edits.Expert.present.rests.0.start', 6 * 240)],
  ['code in place of a loudness', changed(`${NOTE}.loudness`, 'f/><script>')],
  ['an unknown mark', changed(`${NOTE}.marks`, ['<b>'])],
  ['an unknown finger', changed(`${NOTE}.finger`, 9)],
  ['an unknown line', changed(`${NOTE}.spans`, { '"><script>': 4 })],
  ['a line that ends nowhere', changed(`${NOTE}.spans`, { slur: 1e12 })],
  ['signs on no measure', changed('edits.Expert.present.signs', { x: ['fine'] })],
  ['an unknown sign', changed('edits.Expert.present.signs', { 0: ['stop'] })],
])('refuses a song with %s', (_, value) => {
  expect(() => readDetails(value)).toThrow();
});

const { id: _s, original: _so, backing: _sb, ...sheetDetails } = sheetProject();
const roundTrip = (value: unknown) => JSON.parse(JSON.stringify(value));

test('keeps a sheet music song', () => {
  expect(readDetails(roundTrip(sheetDetails))).toEqual(sheetDetails);
});

test('refuses a sheet that could break the song', () => {
  const sheet = sheetDetails.sheet!;
  const last = totalLength(sheet);
  const broken = [
    { ...sheet, notes: [{ start: last, length: 960, midi: 60 }] },
    {
      ...sheet,
      notes: [
        { start: 0, length: 1920, midi: 60 },
        { start: 960, length: 960, midi: 62 },
      ],
    },
    { ...sheet, key: { ...sheet.key, tonic: 12 } },
    { ...sheet, meters: [{ measure: 0, beats: 0, beatType: 4 }] },
    { ...sheet, meters: [{ measure: 0, beats: 4, beatType: 3 }] },
    { ...sheet, meters: [{ measure: 1, beats: 4, beatType: 4 }] },
    { ...sheet, measures: 3001 },
    { ...sheet, bpm: 0 },
  ];
  for (const bad of broken) expect(() => readDetails(roundTrip({ ...sheetDetails, sheet: bad }))).toThrow();
});

test('keeps tuplets and grace notes', () => {
  const sheet = sheetDetails.sheet!;
  const notes = [
    { start: 0, length: 320, midi: 67, graces: [{ midi: 69, alter: 1, slash: true }] },
    { start: 320, length: 320, midi: 69 },
    { start: 640, length: 320, midi: 71 },
  ];
  const tuplets = [{ start: 0, end: 960, actual: 3, normal: 2 }];
  const song = { ...sheetDetails, sheet: { ...sheet, notes, tuplets } };
  expect(readDetails(roundTrip(song)).sheet).toEqual(song.sheet);
  const edits = { Beginner: { past: [], present: { notes, tuplets, changes: 1 }, future: [] } };
  expect(readDetails(roundTrip({ ...song, edits })).edits).toEqual(edits);
});

test('refuses tuplets and grace notes that could break the song', () => {
  const sheet = sheetDetails.sheet!;
  const tuplet = { start: 0, end: 960, actual: 3, normal: 2 };
  const broken = [
    { ...sheet, tuplets: [{ ...tuplet, end: 0 }] },
    { ...sheet, tuplets: [{ ...tuplet, actual: 1 }] },
    { ...sheet, tuplets: [{ ...tuplet, normal: 17 }] },
    { ...sheet, tuplets: [{ ...tuplet, end: 4800 }] },
    { ...sheet, tuplets: [tuplet, { ...tuplet, start: 480, end: 1440 }] },
    { ...sheet, notes: [{ start: 0, length: 960, midi: 60, graces: [{ midi: 128 }] }] },
    { ...sheet, notes: [{ start: 0, length: 960, midi: 60, graces: Array(9).fill({ midi: 60 }) }] },
    { ...sheet, notes: [{ start: 0, length: 960, midi: 60, graces: [{ midi: 60, alter: 2 }] }] },
  ];
  for (const bad of broken) expect(() => readDetails(roundTrip({ ...sheetDetails, sheet: bad }))).toThrow();
});

test('refuses a song with no melody and no sheet', () => {
  const { sheet: _, ...noSheet } = sheetDetails;
  expect(() => readDetails(roundTrip(noSheet))).toThrow();
});

test('drops the count of left-out notes from songs saved before rhythms were exact', () => {
  const { id: _, original: __, backing: ___, ...details } = sheetProject();
  expect(readDetails(roundTrip({ ...details, shortNotes: 2 }))).not.toHaveProperty('shortNotes');
});

test('checks many tuplets quickly, even when every bar changes time signature', () => {
  const sheet = sheetDetails.sheet!;
  const meters = Array.from({ length: 3000 }, (_, i) => ({ measure: i, beats: 2 + (i % 2), beatType: 4 as const }));
  const bars = { ...sheet, meters, measures: 3000, notes: [] };
  const end = totalLength(bars);
  // Near the end, where finding the bar takes longest.
  const tuplets = Array.from({ length: 20_000 }, (_, i) => {
    const start = end - 240 * (20_000 - i);
    return { start, end: start + 1, actual: 3, normal: 2 };
  });
  const started = performance.now();
  readDetails(roundTrip({ ...sheetDetails, sheet: { ...bars, tuplets } }));
  expect(performance.now() - started).toBeLessThan(300);
});
