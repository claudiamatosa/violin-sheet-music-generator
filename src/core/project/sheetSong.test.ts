import { expect, test } from 'vitest';
import { SAMPLE_RATE } from '@/core/audio/types';
import { totalLength } from '@/core/score/bars';
import { readMusicXml } from '@/core/score/readMusicXml';
import { odeToJoy } from '@/test/musicXml';
import { mixedMeters } from '@/test/projects';
import { evenGrid, sheetSong } from './sheetSong';

const source = { title: 'ode-to-joy', fileName: 'ode-to-joy.musicxml' };

test('spaces beats evenly from the tempo and time signature', () => {
  const { score } = readMusicXml(odeToJoy(), source.fileName);
  const grid = evenGrid(score);
  expect(grid).toMatchObject({ beatsPerBar: 4, bpm: 96 });
  expect(grid.beats).toHaveLength(16 * 4 + 1);
  expect(grid.beats[1] - grid.beats[0]).toBeCloseTo(60 / 96);
  expect(grid.beats.at(-1)).toBeCloseTo(40);
});

test('makes a song with the written score and a piano backing', () => {
  const song = sheetSong(readMusicXml(odeToJoy(), source.fileName), source);
  expect(song.title).toBe('Ode to Joy');
  expect(song.fileName).toBe('ode-to-joy.musicxml');
  expect(song.sheet?.notes).toHaveLength(62);
  expect(song.melody).toEqual([]);
  expect(song.original).toBeUndefined();
  expect(song.duration).toBeCloseTo(42);
  expect(song.backing?.left).toHaveLength(Math.ceil(42 * SAMPLE_RATE));
  expect(song.backing?.left.some((v) => v !== 0)).toBe(true);
  expect(song.settings).toEqual({
    difficulty: 'Beginner',
    accompaniment: 'backing-metronome',
    position: 0,
    followScore: true,
  });
});

test('has no backing without a piano part, and plays the metronome instead', () => {
  const song = sheetSong(readMusicXml(odeToJoy(true), source.fileName), source);
  expect(song.backing).toBeUndefined();
  expect(song.settings.accompaniment).toBe('metronome');
});

test('names the song after the file when the music has no title', () => {
  const music = readMusicXml(odeToJoy(true), source.fileName);
  expect(sheetSong({ ...music, title: undefined }, source).title).toBe('ode-to-joy');
});

test('plays repeats and endings as written', () => {
  const music = readMusicXml(odeToJoy(true), source.fileName);
  expect(sheetSong(music, source).settings.followScore).toBe(true);
});

test('refuses music the app could not open again once saved', () => {
  const music = readMusicXml(odeToJoy(true), source.fileName);
  const outside = { ...music, score: { ...music.score, notes: [{ start: 9999 * 240, length: 960, midi: 60 }] } };
  expect(() => sheetSong(outside, source)).toThrow(expect.objectContaining({ reason: 'unreadable' }));
});

test('refuses a piano part with more sound than anyone could play', () => {
  const music = readMusicXml(odeToJoy(), source.fileName);
  const held = Array.from({ length: 4000 }, (_, i) => ({
    start: (i % 16) * 960,
    length: 160 * 240,
    midi: 40 + (i % 40),
  }));
  expect(() => sheetSong({ ...music, piano: held }, source)).toThrow(expect.objectContaining({ reason: 'too-long' }));
});

test('renders a busy five-minute accompaniment quickly', () => {
  const music = readMusicXml(odeToJoy(), source.fileName);
  const score = { ...music.score, measures: 120, bpm: 96 };
  const piano = Array.from({ length: 2000 }, (_, i) => ({ start: i * 4, length: 4, midi: 40 + (i % 40) }));
  const started = performance.now();
  sheetSong({ ...music, score, piano: piano.filter((n) => n.start < 120 * 16) }, source);
  expect(performance.now() - started).toBeLessThan(1500);
});

test('puts a beat on every quarter note across bars of any length', () => {
  const score = mixedMeters();
  const grid = evenGrid(score);
  expect(grid.beats).toHaveLength(totalLength(score) / 960 + 1);
  expect(grid.beatsPerBar).toBe(4);
});
