import { expect, test } from 'vitest';
import { mixStereo, renderMetronome, renderViolin } from './render';
import { encodeWav } from './wav';

const grid = { beats: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4], beatsPerBar: 4, bpm: 120 };
const peak = (x: Float32Array, from: number, to: number, rate: number) =>
  x.slice(from * rate, to * rate).reduce((m, v) => Math.max(m, Math.abs(v)), 0);

test('plays the violin where notes are written and is silent elsewhere', () => {
  const audio = renderViolin([{ start: 4, length: 4, midi: 69 }], grid, 3, 8000);
  expect(audio).toHaveLength(24000);
  expect(peak(audio, 0, 0.5, 8000)).toBe(0);
  expect(peak(audio, 0.6, 0.9, 8000)).toBeGreaterThan(0.05);
  expect(peak(audio, 1.05, 3, 8000)).toBe(0);
});

test('clicks on every beat, louder at the start of the bar', () => {
  const audio = renderMetronome(grid, 3, 8000);
  expect(peak(audio, 0.5, 0.55, 8000)).toBeGreaterThan(0.1);
  expect(peak(audio, 0.3, 0.45, 8000)).toBeLessThan(0.01);
  expect(peak(audio, 2, 2.05, 8000)).toBeGreaterThan(peak(audio, 0.5, 0.55, 8000));
});

test('adds a mono track to both sides without clipping', () => {
  const loud = new Float32Array([0.9, -0.9]);
  const { left, right } = mixStereo({ left: loud, right: loud }, loud);
  expect(Math.max(...left.map(Math.abs))).toBeLessThanOrEqual(1);
  expect(right[1]).toBeLessThan(0);
});

test('writes a standard stereo WAV file', async () => {
  const wav = new DataView(encodeWav(new Float32Array([0, 1]), new Float32Array([-1, 0]), 44100));
  const text = (at: number) => String.fromCharCode(...[0, 1, 2, 3].map((i) => wav.getUint8(at + i)));
  expect([text(0), text(8), text(36)]).toEqual(['RIFF', 'WAVE', 'data']);
  expect(wav.getUint16(22, true)).toBe(2);
  expect(wav.getUint32(24, true)).toBe(44100);
  expect([44, 46, 48, 50].map((at) => wav.getInt16(at, true))).toEqual([0, -32767, 32767, 0]);
});
