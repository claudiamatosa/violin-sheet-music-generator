import { expect, test } from 'vitest';
import { fileSlug, formatTime } from './format';

test.each([
  [0, '0:00'],
  [9.9, '0:09'],
  [60, '1:00'],
  [59.9995, '1:00'],
  [605, '10:05'],
])('writes %s seconds as %s', (seconds, text) => {
  expect(formatTime(seconds)).toBe(text);
});

test.each([
  ['I Have To Tell You', 'i-have-to-tell-you'],
  ['  What?! (live)  ', 'what-live'],
  ['夜に駆ける', '夜に駆ける'.normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-')],
  ['???', 'score'],
])('names a file for "%s"', (title, slug) => {
  expect(fileSlug(title)).toBe(slug);
});
