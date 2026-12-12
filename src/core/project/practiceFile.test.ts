// @vitest-environment node

import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { mixedMeters, sheetProject } from '@/test/projects';
import { openPracticeFile, savePracticeFile } from './practiceFile';
import { sheetSong } from './sheetSong';
import type { Project } from './types';

const project: Project = {
  id: 'original',
  title: 'Northbound',
  fileName: 'northbound.mp3',
  duration: 2 / 44100,
  melody: [{ start: 0, end: 1, midi: 64 }],
  grid: { beats: [0, 0.5, 1], beatsPerBar: 4, bpm: 120 },
  original: { left: new Float32Array([0.5, 0]), right: new Float32Array([0, 0.5]) },
  backing: { left: new Float32Array([0.25, 0]), right: new Float32Array([0, -0.25]) },
  settings: { difficulty: 'Expert', accompaniment: 'metronome', position: 12.5 },
  edits: {
    Expert: {
      past: [null],
      present: { notes: [{ start: 0, length: 4, midi: 64, marks: ['hold'], spans: {} }], rests: [], changes: 1 },
      future: [],
    },
  },
};

test('reopens a saved song with its music, audio, changes and place', async () => {
  const opened = await openPracticeFile(savePracticeFile(project));
  const { original, backing, ...rest } = opened;
  const { original: _o, backing: _b, ...expected } = project;
  expect(rest).toEqual({ ...expected, id: expect.any(String) });
  expect(rest.id).not.toBe('original');
  expect(backing?.right[1]).toBeCloseTo(-0.25, 3);
  expect(original?.left[0]).toBeCloseTo(0.5, 3);
});

test('rejects a file that is not a practice file', async () => {
  await expect(openPracticeFile(new Blob(['hello']))).rejects.toMatchObject({ reason: 'not-practice' });
});

test('rejects a practice file from a newer version', async () => {
  const { zipSync, strToU8 } = await import('fflate');
  const blob = new Blob([zipSync({ 'project.json': strToU8('{"version":99}') })]);
  await expect(openPracticeFile(blob)).rejects.toMatchObject({ reason: 'newer-practice' });
});

test('opens files from before scores could be changed', async () => {
  const { strFromU8, strToU8, unzipSync, zipSync } = await import('fflate');
  const files = unzipSync(new Uint8Array(await savePracticeFile({ ...project, edits: undefined }).arrayBuffer()));
  const details = { ...JSON.parse(strFromU8(files['project.json'])), version: 1 };
  const old = new Blob([zipSync({ ...files, 'project.json': strToU8(JSON.stringify(details)) })]);
  expect((await openPracticeFile(old)).title).toBe('Northbound');
});

test('rejects a practice file without its audio', async () => {
  const { zipSync, strToU8 } = await import('fflate');
  const blob = new Blob([zipSync({ 'project.json': strToU8('{"version":1}') })]);
  await expect(openPracticeFile(blob)).rejects.toMatchObject({ reason: 'not-practice' });
});

/** A saved song with some of its parts replaced. */
async function tampered(parts: Record<string, Uint8Array>) {
  const { unzipSync, zipSync } = await import('fflate');
  const files = unzipSync(new Uint8Array(await savePracticeFile(project).arrayBuffer()));
  return new Blob([zipSync({ ...files, ...parts }) as Uint8Array<ArrayBuffer>]);
}

test('refuses details that the app could not have written', async () => {
  const { strToU8 } = await import('fflate');
  const { id: _, original: _o, backing: _b, ...details } = project;
  const grid = { ...project.grid, beats: [0, 1e-9] };
  const file = await tampered({ 'project.json': strToU8(JSON.stringify({ version: 2, ...details, grid })) });
  await expect(openPracticeFile(file)).rejects.toMatchObject({ reason: 'not-practice' });
});

test('refuses a recording that is cut short in the middle of a sample', async () => {
  const file = await tampered({ 'original.wav': new Uint8Array(47) });
  await expect(openPracticeFile(file)).rejects.toMatchObject({ reason: 'not-practice' });
});

test('never unpacks a part that is far larger than a song', async () => {
  // Zeros shrink to almost nothing, so this file is small until it is unpacked.
  const file = await tampered({ 'backing.wav': new Uint8Array(110_000_000) });
  await expect(openPracticeFile(file)).rejects.toMatchObject({ reason: 'not-practice' });
});

test('ignores anything else in the file', async () => {
  const file = await tampered({ '../../other.txt': new Uint8Array(4) });
  expect((await openPracticeFile(file)).title).toBe('Northbound');
});

test('does not read a file that is too big to be a song', async () => {
  const file = { size: 1e9, arrayBuffer: () => Promise.reject(new Error('was read')) } as unknown as Blob;
  await expect(openPracticeFile(file)).rejects.toMatchObject({ message: 'not-practice' });
});

test('refuses a file that has the same part twice', async () => {
  const { strFromU8, strToU8, zipSync } = await import('fflate');
  // Two names of the same length, so one can be changed into the other inside the finished file.
  const zip = zipSync({ 'original.wav': new Uint8Array(48), 'originaX.wav': new Uint8Array(48) }, { level: 0 });
  const doubled = strToU8(strFromU8(zip, true).replaceAll('originaX.wav', 'original.wav'), true);
  await expect(openPracticeFile(new Blob([doubled]))).rejects.toMatchObject({
    reason: 'not-practice',
    message: 'Error: original.wav is there twice',
  });
});

test('saves and opens a song from sheet music, with and without a piano part', async () => {
  for (const piano of [true, false]) {
    const song = sheetProject({ piano });
    const { id: _, ...opened } = await openPracticeFile(savePracticeFile(song));
    const { id: __, backing, ...expected } = song;
    expect({ ...opened, backing: undefined }).toEqual({ ...expected, backing: undefined });
    expect(opened.original).toBeUndefined();
    expect(Boolean(opened.backing)).toBe(piano);
  }
});

test('opens version 2 files', async () => {
  const file = new Blob([readFileSync('src/core/project/fixtures/version2.counterpoint')]);
  const opened = await openPracticeFile(file);
  expect(opened.title).toBe('Winter Song');
  expect(opened.original?.left[0]).toBeCloseTo(0.5, 3);
  expect(opened.edits?.Beginner?.present?.changes).toBe(1);
  expect(opened.edits?.Beginner?.present?.notes[0]).toMatchObject({ start: 0, length: 960 });
  expect(opened.sheet).toBeUndefined();
});

test('opens version 3 sheet music files, with their changes, in ticks', async () => {
  const file = new Blob([readFileSync('src/core/project/fixtures/version3-sheet.counterpoint')]);
  const opened = await openPracticeFile(file);
  expect(opened.sheet?.meters).toEqual([{ measure: 0, beats: 4, beatType: 4 }]);
  expect(opened.sheet?.notes.slice(0, 2).map((n) => [n.start, n.length])).toEqual([
    [0, 960],
    [960, 960],
  ]);
  expect(opened.edits?.Beginner?.present?.notes[2]).toMatchObject({ start: 2880, length: 960, midi: 72 });
});

test('saves version 4, in ticks', async () => {
  const { strFromU8, unzipSync } = await import('fflate');
  const files = unzipSync(new Uint8Array(await savePracticeFile(sheetProject()).arrayBuffer()));
  expect(JSON.parse(strFromU8(files['project.json']))).toMatchObject({ version: 4, ticks: true });
  expect((await openPracticeFile(savePracticeFile(sheetProject()))).sheet).toEqual(sheetProject().sheet);
});

test('rejects a song from a recording without its recording', async () => {
  const { strFromU8, unzipSync, zipSync } = await import('fflate');
  const { 'original.wav': _, ...files } = unzipSync(new Uint8Array(await savePracticeFile(project).arrayBuffer()));
  expect(strFromU8(files['project.json'])).toContain('"version":4');
  await expect(openPracticeFile(new Blob([zipSync(files)]))).rejects.toMatchObject({ reason: 'not-practice' });
});

test('saves and reopens songs in any time signature', async () => {
  for (const [beats, beatType] of [
    [3, 8],
    [9, 8],
    [7, 8],
    [3, 16],
    [17, 4],
  ] as const) {
    const sheet = { ...sheetProject().sheet!, meters: [{ measure: 0, beats, beatType }], notes: [] };
    const song = sheetSong({ score: sheet, piano: [] }, { title: 'Odd', fileName: 'odd.musicxml' });
    const opened = await openPracticeFile(savePracticeFile({ ...song, id: 'odd' }));
    expect(opened.sheet?.meters, `${beats}/${beatType}`).toEqual(sheet.meters);
  }
});

test.each([60, 20])('reopens sheet music as long as a song can be, at %i beats a minute', async (bpm) => {
  // Ten minutes exactly, ending inside a beat, with time for the last notes to ring.
  const measures = (bpm * 10 * 2) / 7;
  const score = mixedMeters({ meters: [{ measure: 0, beats: 7, beatType: 8 }], measures: Math.floor(measures), bpm });
  const song = sheetSong({ score, piano: [] }, { title: 'Long', fileName: 'long.musicxml' });
  const exact = { ...song, duration: 605 };
  expect((await openPracticeFile(savePracticeFile(song))).duration).toBe(song.duration);
  expect((await openPracticeFile(savePracticeFile(exact))).duration).toBe(605);
});

test('chooses the metronome when a saved song asks for a backing it does not have', async () => {
  const { backing: _, ...alone } = sheetProject();
  for (const accompaniment of ['backing', 'backing-metronome', 'original'] as const) {
    const saved = savePracticeFile({ ...alone, settings: { ...alone.settings, accompaniment } });
    expect((await openPracticeFile(saved)).settings.accompaniment, accompaniment).toBe('metronome');
  }
  expect((await openPracticeFile(savePracticeFile(project))).settings.accompaniment).toBe('metronome');
});
