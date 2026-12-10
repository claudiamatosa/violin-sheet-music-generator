import { describe, expect, test } from 'vitest';
import {
  canTie,
  dotted,
  isFixed,
  moveSpanEnd,
  moveTo,
  nextLength,
  place,
  remove,
  removeTuplet,
  setFinger,
  setLength,
  setLoudness,
  setPitch,
  toggleMark,
  toggleSign,
  toggleSpan,
  toggleTie,
  tupletAt,
} from './edit';
import { itemAt, itemsOf } from './items';
import { SIXTEENTH as S } from './ticks';
import type { Score, WrittenNote } from './types';

/** Two bars of quarter notes: G A B C, twice. */
const score: Score = {
  notes: [67, 69, 71, 72, 67, 69, 71, 72].map((midi, i) => ({ start: i * 4 * S, length: 4 * S, midi })),
  key: { tonic: 0, minor: false, fifths: 0, scale: [0, 2, 4, 5, 7, 9, 11] },
  meters: [{ measure: 0, beats: 4, beatType: 4 }],
  bpm: 120,
  measures: 2,
};
const at = (s: Score, start: number) => itemAt(s, start)!;
const note = (s: Score, start: number) => at(s, start) as WrittenNote;
const shape = ({ notes }: Score) => notes.map((n) => [n.start, n.length, n.midi]);
const isFull = (s: Score) => itemsOf(s).reduce((end, i) => (i.start === end ? end + i.length : Number.NaN), 0);

test('changes only the pitch of one note', () => {
  const edit = setPitch(score, note(score, 8 * S), { midi: 70, alter: -1 });
  expect(note(edit.score, 8 * S)).toEqual({ start: 8 * S, length: 4 * S, midi: 70, alter: -1 });
  expect(edit).toMatchObject({ at: 8 * S, removed: 0, shortened: 0 });
  expect(note(score, 8 * S).midi).toBe(71);
});

test('takes time from the notes after a longer one', () => {
  const longer = setLength(score, at(score, 0 * S), 6 * S);
  expect(shape(longer.score).slice(0, 3)).toEqual([
    [0 * S, 6 * S, 67],
    [6 * S, 2 * S, 69],
    [8 * S, 4 * S, 71],
  ]);
  expect(longer).toMatchObject({ removed: 0, shortened: 1 });
  const over = setLength(score, at(score, 0 * S), 8 * S);
  expect(over).toMatchObject({ removed: 1, shortened: 0 });
  expect(isFull(over.score)).toBe(32 * S);
});

test('leaves a rest after a shorter note', () => {
  const { score: shorter } = setLength(score, at(score, 0 * S), 2 * S);
  expect(at(shorter, 2 * S)).toEqual({ start: 2 * S, length: 2 * S });
  expect(isFull(shorter)).toBe(32 * S);
});

test('never runs past the last bar line', () => {
  expect(note(setLength(score, at(score, 28 * S), 16 * S).score, 28).length).toBe(4 * S);
  expect(moveTo(score, at(score, 24 * S), 99 * S).at).toBe(28 * S);
  expect(moveTo(score, at(score, 0 * S), -5 * S).at).toBe(0 * S);
});

test('turns a deleted note into a rest of the same length', () => {
  const { score: after } = remove(score, at(score, 4 * S));
  expect(after.notes).toHaveLength(7);
  expect(at(after, 4 * S)).toEqual({ start: 4 * S, length: 4 * S });
});

test('moves a note in time, leaving a rest behind', () => {
  const edit = moveTo(score, at(score, 4 * S), 10 * S);
  expect(edit).toMatchObject({ at: 10 * S, removed: 0, shortened: 2 });
  expect(shape(edit.score).slice(0, 4)).toEqual([
    [0 * S, 4 * S, 67],
    [8 * S, 2 * S, 71],
    [10 * S, 4 * S, 69],
    [14 * S, 2 * S, 72],
  ]);
  expect(isFull(edit.score)).toBe(32 * S);
});

test('adds a note or a rest over what was there', () => {
  const rest = place(score, { start: 8 * S, length: 8 * S });
  expect(rest).toMatchObject({ at: 8 * S, removed: 2 });
  const back = place(rest.score, { start: 8 * S, length: 4 * S, midi: 74 });
  expect(back).toMatchObject({ at: 8 * S, removed: 0 });
  expect(note(back.score, 8 * S).midi).toBe(74);
  expect(at(back.score, 12 * S)).toEqual({ start: 12 * S, length: 4 * S });
  expect(isFull(back.score)).toBe(32 * S);
});

test('adds and removes marks, swapping the ones that contradict each other', () => {
  const marks = (s: Score) => at(s, 4 * S).marks;
  const up = toggleMark(score, at(score, 4 * S), 'up-bow').score;
  const both = toggleMark(up, at(up, 4 * S), 'accent').score;
  expect(marks(both)).toEqual(['up-bow', 'accent']);
  const down = toggleMark(both, at(both, 4 * S), 'down-bow').score;
  expect(marks(down)).toEqual(['accent', 'down-bow']);
  const none = toggleMark(up, at(up, 4 * S), 'up-bow').score;
  expect(at(none, 4 * S)).toEqual(at(score, 4 * S));
});

test('can put a hold on a rest nobody placed', () => {
  const { score: silent } = setLength(score, at(score, 0 * S), 2 * S);
  const { score: held } = toggleMark(silent, at(silent, 2 * S), 'hold');
  expect(at(held, 2 * S)).toEqual({ start: 2 * S, length: 2 * S, marks: ['hold'] });
});

test('keeps one finger and one loudness, removed by choosing them again', () => {
  const first = setFinger(score, note(score, 0 * S), 2).score;
  expect(note(setFinger(first, note(first, 0 * S), 0).score, 0).finger).toBe(0);
  expect(note(setFinger(first, note(first, 0 * S), 2).score, 0)).toEqual(note(score, 0 * S));
  const loud = setLoudness(score, note(score, 0 * S), 'f').score;
  expect(note(loud, 0 * S).loudness).toBe('f');
  expect(note(setLoudness(loud, note(loud, 0 * S), 'f').score, 0)).toEqual(note(score, 0 * S));
});

test('ties only to a neighbour with the same pitch', () => {
  expect(canTie(score, note(score, 0 * S))).toBe(false);
  const same = setPitch(score, note(score, 4 * S), { midi: 67, alter: 0 }).score;
  expect(canTie(same, note(same, 0 * S))).toBe(true);
  const tied = toggleTie(same, note(same, 0 * S)).score;
  expect(note(tied, 0 * S).tied).toBe(true);
  expect(note(toggleTie(tied, note(tied, 0 * S)).score, 0).tied).toBeUndefined();
  // Changing either note undoes the tie.
  expect(note(setPitch(tied, note(tied, 4 * S), { midi: 69, alter: 0 }).score, 0).tied).toBeUndefined();
});

test('starts a slur to the next note and moves its end', () => {
  const slur = toggleSpan(score, note(score, 4 * S), 'slur').score;
  expect(note(slur, 4 * S).spans).toEqual({ slur: 8 * S });
  const longer = moveSpanEnd(slur, note(slur, 4 * S), 'slur', 1).score;
  expect(note(longer, 4 * S).spans).toEqual({ slur: 12 * S });
  expect(moveSpanEnd(slur, note(slur, 4 * S), 'slur', -1).score).toBe(slur);
  expect(note(toggleSpan(slur, note(slur, 4 * S), 'slur').score, 4).spans).toBeUndefined();
  expect(toggleSpan(score, note(score, 28 * S), 'slur').score).toBe(score);
});

test('gets either louder or softer, not both', () => {
  const louder = toggleSpan(score, note(score, 0 * S), 'crescendo').score;
  expect(note(toggleSpan(louder, note(louder, 0 * S), 'diminuendo').score, 0).spans).toEqual({ diminuendo: 4 * S });
});

test('keeps slurs on real notes when those notes change', () => {
  const slur = moveSpanEnd(
    toggleSpan(score, note(score, 0 * S), 'slur').score,
    toggleSpan(score, note(score, 0 * S), 'slur').score.notes[0],
    'slur',
    1,
  ).score;
  expect(note(slur, 0 * S).spans).toEqual({ slur: 8 * S });
  expect(note(remove(slur, at(slur, 8 * S)).score, 0).spans).toEqual({ slur: 4 * S });
  expect(note(moveTo(slur, at(slur, 8 * S), 10 * S).score, 0).spans).toEqual({ slur: 10 * S });
  expect(note(setLength(slur, at(slur, 4 * S), 6 * S).score, 0).spans).toEqual({ slur: 10 * S });
  const alone = remove(slur, at(slur, 4 * S)).score;
  expect(note(remove(alone, at(alone, 8 * S)).score, 0).spans).toBeUndefined();
});

test.each([
  [4 * S, 1, 6 * S],
  [4 * S, -1, 3 * S],
  [5 * S, 1, 6 * S],
  [5 * S, -1, 4 * S],
  [16 * S, 1, undefined],
  [1 * S, -1, undefined],
  [20 * S, -1, 16 * S],
] as const)('steps from length %s by %s', (length, step, expected) => {
  expect(nextLength(length, step)).toBe(expected);
});

test.each([
  [4 * S, 6 * S],
  [6 * S, 4 * S],
  [1 * S, undefined],
  [16 * S, undefined],
  [5 * S, undefined],
])('adds or removes the dot on length %s', (length, expected) => {
  expect(dotted(length)).toBe(expected);
});

test('puts signs on the whole measure, with one closing bar line each', () => {
  const start = toggleSign(score, at(score, 20 * S), 'repeat-start').score;
  const end = toggleSign(start, at(start, 28 * S), 'repeat-end').score;
  expect(end.signs).toEqual({ 1: ['repeat-start', 'repeat-end'] });
  const double = toggleSign(end, at(end, 16 * S), 'double-bar').score;
  expect(double.signs).toEqual({ 1: ['repeat-start', 'double-bar'] });
  expect(toggleSign(start, at(start, 16 * S), 'repeat-start').score.signs).toEqual({});
  // Other changes leave them alone.
  expect(remove(end, at(end, 20 * S)).score.signs).toEqual(end.signs);
});

/** The first beat becomes a triplet of eighths: G A B, then the rest as before. */
const triplet: Score = {
  ...score,
  notes: [
    { start: 0, length: 320, midi: 67 },
    { start: 320, length: 320, midi: 69 },
    { start: 640, length: 320, midi: 71 },
    ...score.notes.slice(1),
  ],
  tuplets: [{ start: 0, end: 960, actual: 3, normal: 2 }],
};
const inTriplet = (s: Score, start: number) => s.notes.find((n) => n.start === start)!;

test('finds the tuplet a note is in', () => {
  expect(tupletAt(triplet, 320)).toEqual(triplet.tuplets![0]);
  expect(tupletAt(triplet, 960)).toBeUndefined();
  expect(isFixed(triplet, inTriplet(triplet, 320))).toBe(true);
  expect(isFixed(triplet, at(triplet, 4 * S))).toBe(false);
});

test('notes in a tuplet keep their place and length', () => {
  const note = inTriplet(triplet, 320);
  expect(setLength(triplet, note, 960).score).toBe(triplet);
  expect(moveTo(triplet, note, 960).score).toBe(triplet);
  expect(setPitch(triplet, note, { midi: 70, alter: -1 }).score.tuplets).toEqual(triplet.tuplets);
});

test('deleting a note in a tuplet leaves a rest in it', () => {
  const { score: after } = remove(triplet, inTriplet(triplet, 320));
  expect(after.tuplets).toEqual(triplet.tuplets);
  expect(after.rests).toEqual([{ start: 320, length: 320 }]);
  expect(after.notes.map((n) => n.start).slice(0, 2)).toEqual([0, 640]);
});

test('removing a triplet makes plain notes at their drawn lengths', () => {
  const edit = removeTuplet(triplet, triplet.tuplets![0]);
  expect(edit.score.tuplets ?? []).toEqual([]);
  expect(edit.score.notes.slice(0, 4).map((n) => [n.start, n.length, n.midi])).toEqual([
    [0, 480, 67],
    [480, 480, 69],
    [960, 480, 71],
    [1440, 480, 69],
  ]);
  expect(edit).toMatchObject({ at: 0, removed: 0, shortened: 1 });
  expect(isFull(edit.score)).toBe(32 * S);
});

test('grace notes stay with their note', () => {
  const graced = {
    ...score,
    notes: score.notes.map((n, i) => (i === 1 ? { ...n, graces: [{ midi: 74, slash: true }] } : n)),
  };
  const graces = [{ midi: 74, slash: true }];
  expect(note(setPitch(graced, note(graced, 4 * S), { midi: 70, alter: 0 }).score, 4 * S).graces).toEqual(graces);
  expect(note(moveTo(graced, note(graced, 4 * S), 6 * S).score, 6 * S).graces).toEqual(graces);
});

test('removing a triplet keeps ties and slurs on the same notes', () => {
  const notes = [
    { start: 0, length: 960, midi: 67, spans: { slur: 1280 } },
    { start: 960, length: 320, midi: 69, tied: true },
    { start: 1280, length: 320, midi: 69, spans: { slur: 1600 } },
    { start: 1600, length: 320, midi: 71 },
    { start: 1920, length: 1920, midi: 72 },
  ];
  const slurred: Score = { ...score, notes, tuplets: [{ start: 960, end: 1920, actual: 3, normal: 2 }] };
  const edit = removeTuplet(slurred, slurred.tuplets![0]);
  expect(edit.score.notes.slice(0, 5)).toEqual([
    { start: 0, length: 960, midi: 67, spans: { slur: 1440 } },
    { start: 960, length: 480, midi: 69, tied: true },
    { start: 1440, length: 480, midi: 69, spans: { slur: 1920 } },
    { start: 1920, length: 480, midi: 71 },
    { start: 2400, length: 1440, midi: 72 },
  ]);
  expect(edit).toMatchObject({ removed: 0, shortened: 1 });
});

describe('adding and moving notes into a tuplet', () => {
  const withRest: Score = {
    ...triplet,
    notes: triplet.notes.filter((n) => n.start !== 320),
    rests: [{ start: 320, length: 320 }],
  };

  test('a new note takes exactly the place of the rest it lands on', () => {
    for (const length of [240, 960]) {
      const edit = place(withRest, { start: 320, length, midi: 74 });
      expect(edit.score.tuplets).toEqual(triplet.tuplets);
      expect(edit.score.notes.slice(0, 3).map((n) => [n.start, n.length, n.midi])).toEqual([
        [0, 320, 67],
        [320, 320, 74],
        [640, 320, 71],
      ]);
      expect(edit.score.rests ?? []).toEqual([]);
      expect(edit).toMatchObject({ removed: 0, shortened: 0 });
    }
  });

  test('a note moved into a tuplet takes all of its time, from its start', () => {
    const moving = note(triplet, 8 * S);
    const edit = moveTo(triplet, moving, 400);
    expect(edit.score.tuplets ?? []).toEqual([]);
    expect(edit.score.notes[0]).toMatchObject({ start: 0, length: 4 * S, midi: moving.midi });
    expect(edit).toMatchObject({ removed: 3 });
    expect(isFull(edit.score)).toBe(32 * S);
  });
});
