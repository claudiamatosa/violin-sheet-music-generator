import { expect, test } from 'vitest';
import { itemAt, itemsOf, soundingNotes } from './items';
import type { Score } from './types';

const score = (over: Partial<Score> = {}): Score => ({
  notes: [
    { start: 0, length: 4, midi: 67 },
    { start: 12, length: 4, midi: 69 },
  ],
  key: { tonic: 0, minor: false, fifths: 0, scale: [0, 2, 4, 5, 7, 9, 11] },
  beatsPerBar: 4,
  bpm: 120,
  measures: 2,
  ...over,
});

test('fills every silence with rests, up to the last bar line', () => {
  expect(itemsOf(score()).map((i) => ['midi' in i ? 'note' : 'rest', i.start, i.length])).toEqual([
    ['note', 0, 4],
    ['rest', 4, 8],
    ['note', 12, 4],
    ['rest', 16, 16],
  ]);
});

test('keeps rests someone placed as they were written', () => {
  const rests = [{ start: 4, length: 2, marks: ['hold' as const] }];
  expect(itemsOf(score({ rests })).slice(1, 4)).toEqual([rests[0], { start: 6, length: 4 }, { start: 10, length: 2 }]);
});

test('finds what is written at a position', () => {
  expect(itemAt(score(), 14)).toMatchObject({ start: 12, midi: 69 });
  expect(itemAt(score(), 5)).toEqual({ start: 4, length: 8 });
  expect(itemAt(score(), 99)).toBeUndefined();
});

test('plays tied notes as one', () => {
  const notes = [
    { start: 0, length: 4, midi: 67, tied: true },
    { start: 4, length: 2, midi: 67, tied: true },
    { start: 6, length: 2, midi: 67 },
    { start: 8, length: 2, midi: 67 },
  ];
  expect(soundingNotes(notes).map((n) => [n.start, n.length])).toEqual([
    [0, 8],
    [8, 2],
  ]);
  expect(notes[0].length).toBe(4);
});
