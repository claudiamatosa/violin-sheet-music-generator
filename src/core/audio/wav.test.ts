import { expect, test } from 'vitest';
import { decodeOwnWav, encodeWav } from './wav';

test('reads back the sound it wrote', () => {
  const left = new Float32Array([0, 0.5, -1]);
  const right = new Float32Array([1, -0.25, 0]);
  const read = decodeOwnWav(new Uint8Array(encodeWav(left, right, 44100)));
  for (const [i, v] of left.entries()) expect(read.left[i]).toBeCloseTo(v, 4);
  for (const [i, v] of right.entries()) expect(read.right[i]).toBeCloseTo(v, 4);
});

test('limits sound that is too loud instead of wrapping it round', () => {
  const read = decodeOwnWav(new Uint8Array(encodeWav(new Float32Array([3]), new Float32Array([-3]), 44100)));
  expect([read.left[0], read.right[0]]).toEqual([1, -1]);
});
