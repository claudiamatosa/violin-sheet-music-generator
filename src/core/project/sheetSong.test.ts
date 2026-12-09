import { expect, test } from 'vitest';
import { SAMPLE_RATE } from '@/core/audio/types';
import { readMusicXml } from '@/core/score/readMusicXml';
import { odeToJoy } from '@/test/musicXml';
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
  expect(song.settings).toEqual({ difficulty: 'Beginner', accompaniment: 'backing-metronome', position: 0 });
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
