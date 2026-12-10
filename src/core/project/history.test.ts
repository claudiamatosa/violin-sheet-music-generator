import { expect, test } from 'vitest';
import { remove, setLength } from '@/core/score/edit';
import { sampleOpen } from '@/test/projects';
import { applyHistory, changeCount, record, redo, reset, type ScoreHistory, undo } from './history';

const generated = sampleOpen().score;
const one = remove(generated, generated.notes[0]).score;
const two = setLength(one, one.notes[0], 2).score;
const notes = (history?: ScoreHistory) => applyHistory(generated, history).notes;

test('starts from the generated score', () => {
  expect(applyHistory(generated, undefined)).toBe(generated);
  expect(changeCount(undefined)).toBe(0);
});

test('steps back and forward through changes', () => {
  const edited = record(record(undefined, one), two);
  expect(changeCount(edited)).toBe(2);
  expect(notes(edited)).toEqual(two.notes);
  const back = undo(edited);
  expect(changeCount(back)).toBe(1);
  expect(notes(back)).toEqual(one.notes);
  expect(notes(undo(back))).toBe(generated.notes);
  expect(undo(undo(back))).toEqual(undo(back));
  expect(redo(back)).toEqual(edited);
  expect(redo(edited)).toBe(edited);
});

test('forgets what was undone once something else changes', () => {
  const branched = record(undo(record(record(undefined, one), two)), two);
  expect(branched.future).toEqual([]);
  expect(changeCount(branched)).toBe(2);
});

test('goes back to the generated score, and can undo that', () => {
  const edited = record(undefined, one);
  const clean = reset(edited);
  expect(changeCount(clean)).toBe(0);
  expect(applyHistory(generated, clean)).toBe(generated);
  expect(notes(undo(clean))).toEqual(one.notes);
});

test('keeps a limited number of steps', () => {
  let history: ScoreHistory | undefined;
  for (let i = 0; i < 150; i++) history = record(history, one);
  expect(history!.past).toHaveLength(100);
  expect(changeCount(history)).toBe(150);
});

test('remembers repeats as well as notes', () => {
  const repeated = { ...generated, signs: { 0: ['repeat-start' as const] } };
  const history = record(undefined, repeated);
  expect(applyHistory(generated, history).signs).toEqual(repeated.signs);
  expect(applyHistory(generated, undo(history)).signs).toBeUndefined();
});

test('remembers tuplets', () => {
  const { score } = sampleOpen();
  const triplet = { ...score, tuplets: [{ start: 0, end: 960, actual: 3, normal: 2 }] };
  expect(applyHistory(score, record(undefined, triplet)).tuplets).toEqual(triplet.tuplets);
  expect(applyHistory(triplet, record(undefined, score)).tuplets).toBeUndefined();
});
