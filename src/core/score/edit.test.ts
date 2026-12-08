import { expect, test } from 'vitest';
import {
  canTie,
  dotted,
  moveSpanEnd,
  moveTo,
  nextLength,
  place,
  remove,
  setFinger,
  setLength,
  setLoudness,
  setPitch,
  toggleMark,
  toggleSign,
  toggleSpan,
  toggleTie,
} from './edit';
import { itemAt, itemsOf } from './items';
import type { Score, WrittenNote } from './types';

/** Two bars of quarter notes: G A B C, twice. */
const score: Score = {
  notes: [67, 69, 71, 72, 67, 69, 71, 72].map((midi, i) => ({ start: i * 4, length: 4, midi })),
  key: { tonic: 0, minor: false, fifths: 0, scale: [0, 2, 4, 5, 7, 9, 11] },
  beatsPerBar: 4,
  bpm: 120,
  measures: 2,
};
const at = (s: Score, start: number) => itemAt(s, start)!;
const note = (s: Score, start: number) => at(s, start) as WrittenNote;
const shape = ({ notes }: Score) => notes.map((n) => [n.start, n.length, n.midi]);
const isFull = (s: Score) => itemsOf(s).reduce((end, i) => (i.start === end ? end + i.length : Number.NaN), 0);

test('changes only the pitch of one note', () => {
  const edit = setPitch(score, note(score, 8), { midi: 70, alter: -1 });
  expect(note(edit.score, 8)).toEqual({ start: 8, length: 4, midi: 70, alter: -1 });
  expect(edit).toMatchObject({ at: 8, removed: 0, shortened: 0 });
  expect(note(score, 8).midi).toBe(71);
});

test('takes time from the notes after a longer one', () => {
  const longer = setLength(score, at(score, 0), 6);
  expect(shape(longer.score).slice(0, 3)).toEqual([
    [0, 6, 67],
    [6, 2, 69],
    [8, 4, 71],
  ]);
  expect(longer).toMatchObject({ removed: 0, shortened: 1 });
  const over = setLength(score, at(score, 0), 8);
  expect(over).toMatchObject({ removed: 1, shortened: 0 });
  expect(isFull(over.score)).toBe(32);
});

test('leaves a rest after a shorter note', () => {
  const { score: shorter } = setLength(score, at(score, 0), 2);
  expect(at(shorter, 2)).toEqual({ start: 2, length: 2 });
  expect(isFull(shorter)).toBe(32);
});

test('never runs past the last bar line', () => {
  expect(note(setLength(score, at(score, 28), 16).score, 28).length).toBe(4);
  expect(moveTo(score, at(score, 24), 99).at).toBe(28);
  expect(moveTo(score, at(score, 0), -5).at).toBe(0);
});

test('turns a deleted note into a rest of the same length', () => {
  const { score: after } = remove(score, at(score, 4));
  expect(after.notes).toHaveLength(7);
  expect(at(after, 4)).toEqual({ start: 4, length: 4 });
});

test('moves a note in time, leaving a rest behind', () => {
  const edit = moveTo(score, at(score, 4), 10);
  expect(edit).toMatchObject({ at: 10, removed: 0, shortened: 2 });
  expect(shape(edit.score).slice(0, 4)).toEqual([
    [0, 4, 67],
    [8, 2, 71],
    [10, 4, 69],
    [14, 2, 72],
  ]);
  expect(isFull(edit.score)).toBe(32);
});

test('adds a note or a rest over what was there', () => {
  const rest = place(score, { start: 8, length: 8 });
  expect(rest).toMatchObject({ at: 8, removed: 2 });
  const back = place(rest.score, { start: 8, length: 4, midi: 74 });
  expect(back).toMatchObject({ at: 8, removed: 0 });
  expect(note(back.score, 8).midi).toBe(74);
  expect(at(back.score, 12)).toEqual({ start: 12, length: 4 });
  expect(isFull(back.score)).toBe(32);
});

test('adds and removes marks, swapping the ones that contradict each other', () => {
  const marks = (s: Score) => at(s, 4).marks;
  const up = toggleMark(score, at(score, 4), 'up-bow').score;
  const both = toggleMark(up, at(up, 4), 'accent').score;
  expect(marks(both)).toEqual(['up-bow', 'accent']);
  const down = toggleMark(both, at(both, 4), 'down-bow').score;
  expect(marks(down)).toEqual(['accent', 'down-bow']);
  const none = toggleMark(up, at(up, 4), 'up-bow').score;
  expect(at(none, 4)).toEqual(at(score, 4));
});

test('can put a hold on a rest nobody placed', () => {
  const { score: silent } = setLength(score, at(score, 0), 2);
  const { score: held } = toggleMark(silent, at(silent, 2), 'hold');
  expect(at(held, 2)).toEqual({ start: 2, length: 2, marks: ['hold'] });
});

test('keeps one finger and one loudness, removed by choosing them again', () => {
  const first = setFinger(score, note(score, 0), 2).score;
  expect(note(setFinger(first, note(first, 0), 0).score, 0).finger).toBe(0);
  expect(note(setFinger(first, note(first, 0), 2).score, 0)).toEqual(note(score, 0));
  const loud = setLoudness(score, note(score, 0), 'f').score;
  expect(note(loud, 0).loudness).toBe('f');
  expect(note(setLoudness(loud, note(loud, 0), 'f').score, 0)).toEqual(note(score, 0));
});

test('ties only to a neighbour with the same pitch', () => {
  expect(canTie(score, note(score, 0))).toBe(false);
  const same = setPitch(score, note(score, 4), { midi: 67, alter: 0 }).score;
  expect(canTie(same, note(same, 0))).toBe(true);
  const tied = toggleTie(same, note(same, 0)).score;
  expect(note(tied, 0).tied).toBe(true);
  expect(note(toggleTie(tied, note(tied, 0)).score, 0).tied).toBeUndefined();
  // Changing either note undoes the tie.
  expect(note(setPitch(tied, note(tied, 4), { midi: 69, alter: 0 }).score, 0).tied).toBeUndefined();
});

test('starts a slur to the next note and moves its end', () => {
  const slur = toggleSpan(score, note(score, 4), 'slur').score;
  expect(note(slur, 4).spans).toEqual({ slur: 8 });
  const longer = moveSpanEnd(slur, note(slur, 4), 'slur', 1).score;
  expect(note(longer, 4).spans).toEqual({ slur: 12 });
  expect(moveSpanEnd(slur, note(slur, 4), 'slur', -1).score).toBe(slur);
  expect(note(toggleSpan(slur, note(slur, 4), 'slur').score, 4).spans).toBeUndefined();
  expect(toggleSpan(score, note(score, 28), 'slur').score).toBe(score);
});

test('gets either louder or softer, not both', () => {
  const louder = toggleSpan(score, note(score, 0), 'crescendo').score;
  expect(note(toggleSpan(louder, note(louder, 0), 'diminuendo').score, 0).spans).toEqual({ diminuendo: 4 });
});

test('keeps slurs on real notes when those notes change', () => {
  const slur = moveSpanEnd(
    toggleSpan(score, note(score, 0), 'slur').score,
    toggleSpan(score, note(score, 0), 'slur').score.notes[0],
    'slur',
    1,
  ).score;
  expect(note(slur, 0).spans).toEqual({ slur: 8 });
  expect(note(remove(slur, at(slur, 8)).score, 0).spans).toEqual({ slur: 4 });
  expect(note(moveTo(slur, at(slur, 8), 10).score, 0).spans).toEqual({ slur: 10 });
  expect(note(setLength(slur, at(slur, 4), 6).score, 0).spans).toEqual({ slur: 10 });
  const alone = remove(slur, at(slur, 4)).score;
  expect(note(remove(alone, at(alone, 8)).score, 0).spans).toBeUndefined();
});

test.each([
  [4, 1, 6],
  [4, -1, 3],
  [5, 1, 6],
  [5, -1, 4],
  [16, 1, undefined],
  [1, -1, undefined],
  [20, -1, 16],
] as const)('steps from length %s by %s', (length, step, expected) => {
  expect(nextLength(length, step)).toBe(expected);
});

test.each([
  [4, 6],
  [6, 4],
  [1, undefined],
  [16, undefined],
  [5, undefined],
])('adds or removes the dot on length %s', (length, expected) => {
  expect(dotted(length)).toBe(expected);
});

test('puts signs on the whole measure, with one closing bar line each', () => {
  const start = toggleSign(score, at(score, 20), 'repeat-start').score;
  const end = toggleSign(start, at(start, 28), 'repeat-end').score;
  expect(end.signs).toEqual({ 1: ['repeat-start', 'repeat-end'] });
  const double = toggleSign(end, at(end, 16), 'double-bar').score;
  expect(double.signs).toEqual({ 1: ['repeat-start', 'double-bar'] });
  expect(toggleSign(start, at(start, 16), 'repeat-start').score.signs).toEqual({});
  // Other changes leave them alone.
  expect(remove(end, at(end, 20)).score.signs).toEqual(end.signs);
});
