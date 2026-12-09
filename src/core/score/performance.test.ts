import { expect, test } from 'vitest';
import { leavesRecording, perform } from './performance';
import { SIXTEENTH as S } from './ticks';
import type { Score } from './types';

/** Three bars of half notes. A beat is half a second, and the music starts after one second. */
const grid = { beats: Array.from({ length: 20 * S }, (_, i) => 1 + i / 2), beatsPerBar: 4, bpm: 120 };
const score = (over: Partial<Score> = {}): Score => ({
  notes: [0, 1, 2, 3, 4, 5].map((i) => ({ start: i * 8 * S, length: 8 * S, midi: 60 + i })),
  key: { tonic: 0, minor: false, fifths: 0, scale: [] },
  meters: [{ measure: 0, beats: 4, beatType: 4 }],
  bpm: 120,
  measures: 3,
  ...over,
});
const DURATION = 8;
const names = (p: ReturnType<typeof perform>) => p.notes.map((n) => `${n.midi - 60}@${n.start}-${n.end}`).join(' ');
const hold = score({ notes: score().notes.map((n) => (n.start === 8 * S ? { ...n, marks: ['hold' as const] } : n)) });
const repeat = score({ signs: { 1: ['repeat-end'] } });

test('only offers to follow a score that leaves the recording', () => {
  expect(leavesRecording(score())).toBe(false);
  expect(leavesRecording(score({ signs: { 1: ['double-bar'] } }))).toBe(false);
  expect(leavesRecording(hold)).toBe(true);
  expect(leavesRecording(repeat)).toBe(true);
  expect(leavesRecording(score({ rests: [], notes: [{ start: 0, length: 4 * S, midi: 60, marks: ['break'] }] }))).toBe(
    true,
  );
});

test.each([score(), hold, repeat])('plays straight through the recording unless asked not to', (written) => {
  const straight = perform(written, grid, DURATION, false);
  expect(straight).toMatchObject({ duration: DURATION, cuts: [{ from: 0, to: DURATION, at: 0 }] });
  expect(names(straight)).toBe('0@1-2 1@2-3 2@3-4 3@4-5 4@5-6 5@6-7');
  expect(straight.clicks[0]).toEqual({ time: 1, strong: true });
  expect(straight.writtenAt(2)).toBe(8 * S);
  expect(straight.timeOf(8 * S)).toBe(2);
});

test('plays a repeated part of the recording twice', () => {
  const p = perform(repeat, grid, DURATION, true);
  expect(names(p)).toBe('0@1-2 1@2-3 2@3-4 3@4-5 0@5-6 1@6-7 2@7-8 3@8-9 4@9-10 5@10-11');
  expect(p.cuts).toEqual([
    { from: 0, to: 1, at: 0 },
    { from: 1, to: 5, at: 1 },
    { from: 1, to: 7, at: 5 },
    { from: 7, to: 8, at: 11 },
  ]);
  expect(p.duration).toBe(12);
  // Both times through, the same place in the score is shown.
  expect([p.writtenAt(2.5), p.writtenAt(6.5)]).toEqual([12 * S, 12 * S]);
  expect(p.timeOf(12 * S)).toBe(2.5);
  expect(p.clicks.filter((c) => c.strong).map((c) => c.time)).toEqual([1, 3, 5, 7, 9, 11]);
});

test('stops the recording while a note is held', () => {
  const p = perform(hold, grid, DURATION, true);
  // As long again: one second more.
  expect(names(p)).toBe('0@1-2 1@2-4 2@4-5 3@5-6 4@6-7 5@7-8');
  expect(p.cuts.slice(1, 3)).toEqual([
    { from: 1, to: 3, at: 1 },
    { from: 3, to: 7, at: 4 },
  ]);
  expect(p.duration).toBe(9);
  expect(p.writtenAt(3.9)).toBeLessThan(16 * S);
  expect(p.writtenAt(3.9)).toBeGreaterThan(15 * S);
  expect(p.writtenAt(4)).toBe(16 * S);
});

test('is silent for a beat at a break', () => {
  const broken = score({
    notes: score().notes.map((n) => (n.start === 8 * S ? { ...n, marks: ['break' as const] } : n)),
  });
  const p = perform(broken, grid, DURATION, true);
  expect(names(p)).toBe('0@1-2 1@2-3 2@3.5-4.5 3@4.5-5.5 4@5.5-6.5 5@6.5-7.5');
});

test('cuts a long note short where the score jumps away', () => {
  const p = perform(
    score({ notes: [{ start: 24 * S, length: 16 * S, midi: 60 }], signs: { 1: ['repeat-end'] } }),
    grid,
    DURATION,
    true,
  );
  expect(names(p)).toBe('0@4-5 0@8-10');
});
