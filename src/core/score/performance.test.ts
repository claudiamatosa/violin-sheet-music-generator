import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { evenGrid } from '@/core/project/sheetSong';
import { mixedMeters } from '@/test/projects';
import { totalLength } from './bars';
import { leavesRecording, type Performance, perform } from './performance';
import { makeScore } from './score';
import { SIXTEENTH as S } from './ticks';
import type { BeatGrid, Difficulty, Score, SungNote } from './types';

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

test('performance of a recording song is unchanged', () => {
  const golden = JSON.parse(readFileSync('src/core/score/fixtures/recordingScores.json', 'utf8'));
  for (const [name, saved] of Object.entries<Golden>(golden)) {
    const level = name.split('/')[1] as Difficulty;
    const written = makeScore(saved.song.melody, saved.song.grid, level);
    const pick = ({ notes, clicks, cuts, duration }: Performance) => ({ notes, clicks, cuts, duration });
    expect(pick(perform(written, saved.song.grid, saved.song.duration, false)), name).toEqual(saved.straight);
    const repeated = { ...written, signs: { 1: ['repeat-end' as const] } };
    expect(pick(perform(repeated, saved.song.grid, saved.song.duration, true)), name).toEqual(saved.followed);
  }
});

/** Quarter notes at 120 a minute: half a second each, from the start. */
const even = (s: Score) => evenGrid(s);

test("clicks follow each bar's time signature", () => {
  const s = mixedMeters();
  const p = perform(s, even(s), totalLength(s) / 1920, true);
  expect(p.clicks).toHaveLength(4 + 4 + 3 + 3);
  expect(p.clicks.filter((c) => c.strong).map((c) => c.time)).toEqual([0, 2, 4, 4.75]);
  const compound = mixedMeters({ meters: [{ measure: 0, beats: 6, beatType: 8 }], measures: 2 });
  expect(perform(compound, even(compound), 3, true).clicks.map((c) => c.time)).toEqual([0, 0.75, 1.5, 2.25]);
});

test('grace notes sound just before their note', () => {
  const notes = [
    { start: 0, length: 960, midi: 60 },
    { start: 960, length: 960, midi: 62, graces: [{ midi: 64 }] },
    { start: 1920, length: 960, midi: 65, graces: [{ midi: 67, slash: true }] },
  ];
  const s = mixedMeters({ notes, meters: [{ measure: 0, beats: 4, beatType: 4 }], measures: 1 });
  const p = perform(s, even(s), 2, true);
  expect(p.notes.map((n) => [n.midi, n.start, n.end])).toEqual([
    [60, 0, 0.4375],
    [64, 0.4375, 0.5],
    [62, 0.5, 0.96875],
    [67, 0.96875, 1],
    [65, 1, 1.5],
  ]);
});

test('repeats work across bars of different lengths', () => {
  const s = mixedMeters({ signs: { 2: ['repeat-end'] } });
  const p = perform(s, even(s), totalLength(s) / 1920, true);
  expect(p.duration).toBeCloseTo(2 + 2 + 0.75 + 2 + 2 + 0.75 + 0.75);
  expect(p.clicks.filter((c) => c.strong)).toHaveLength(7);
});

interface Golden {
  song: { melody: SungNote[]; grid: BeatGrid; duration: number };
  straight: Pick<Performance, 'notes' | 'clicks' | 'cuts' | 'duration'>;
  followed: Pick<Performance, 'notes' | 'clicks' | 'cuts' | 'duration'>;
}

test('grace notes before the first note take their time from it', () => {
  const notes = [{ start: 0, length: 960, midi: 62, graces: [{ midi: 64 }] }];
  const s = mixedMeters({ notes, meters: [{ measure: 0, beats: 4, beatType: 4 }], measures: 1 });
  expect(perform(s, even(s), 2, true).notes.map((n) => [n.midi, n.start, n.end])).toEqual([
    [64, 0, 0.0625],
    [62, 0.0625, 0.5],
  ]);
});

test('grace notes before the first note of a repeat are heard every time', () => {
  const notes = [
    { start: 0, length: 3840, midi: 60 },
    { start: 3840, length: 3840, midi: 62, graces: [{ midi: 64 }, { midi: 65 }] },
  ];
  const s = mixedMeters({
    notes,
    meters: [{ measure: 0, beats: 4, beatType: 4 }],
    measures: 2,
    signs: { 1: ['repeat-start', 'repeat-end'] },
  });
  expect(perform(s, even(s), 4, true).notes.map((n) => [n.midi, n.start, n.end])).toEqual([
    [60, 0, 1.875],
    [64, 1.875, 1.9375],
    [65, 1.9375, 2],
    [62, 2, 4],
    // Going back, the note before is another one: the time comes from the note the grace notes lead to.
    [64, 4, 4.0625],
    [65, 4.0625, 4.125],
    [62, 4.125, 6],
  ]);
});

test('grace notes after a pause are heard once', () => {
  const notes = [
    { start: 0, length: 1920, midi: 60, marks: ['hold' as const] },
    { start: 1920, length: 1920, midi: 62, graces: [{ midi: 64 }] },
  ];
  const s = mixedMeters({ notes, meters: [{ measure: 0, beats: 4, beatType: 4 }], measures: 1 });
  expect(perform(s, even(s), 2, true).notes.filter((n) => n.midi === 64)).toHaveLength(1);
});
