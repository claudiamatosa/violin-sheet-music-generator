import { expect, test } from 'vitest';
import { waveformPeaks } from './waveformPeaks';

test('shows loud and quiet parts relative to the loudest', () => {
  const samples = Float32Array.from({ length: 320 }, (_, i) => (i < 160 ? 0.1 : -0.4));
  const [quiet, loud] = waveformPeaks(samples, 2);
  expect(quiet).toBeCloseTo(0.25);
  expect(loud).toBe(1);
});

test('draws silence and very short sounds flat', () => {
  expect(waveformPeaks(new Float32Array(100), 4)).toEqual([0, 0, 0, 0]);
  expect(waveformPeaks(new Float32Array(0), 2)).toEqual([0, 0]);
});
