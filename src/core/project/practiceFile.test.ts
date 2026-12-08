// @vitest-environment node
import { expect, test } from 'vitest';
import { openPracticeFile, savePracticeFile } from './practiceFile';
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
  expect(backing.right[1]).toBeCloseTo(-0.25, 3);
  expect(original.left[0]).toBeCloseTo(0.5, 3);
});

test('rejects a file that is not a practice file', async () => {
  await expect(openPracticeFile(new Blob(['hello']))).rejects.toThrow('not-practice');
});

test('rejects a practice file from a newer version', async () => {
  const { zipSync, strToU8 } = await import('fflate');
  const blob = new Blob([zipSync({ 'project.json': strToU8('{"version":99}') })]);
  await expect(openPracticeFile(blob)).rejects.toThrow('newer-practice');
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
  await expect(openPracticeFile(blob)).rejects.toThrow('not-practice');
});
