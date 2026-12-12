import { expect, test } from 'vitest';
import { rowsThatFit } from './useRowsThatFit';

test.each([
  ['every song, when all of them fit', 270, 3, 3],
  ['as many as fit above the button', 270, 10, 2],
  ['more in a taller window', 600, 10, 6],
  ['two, however small the window is', -200, 10, 2],
  ['the only song', -200, 1, 1],
  ['no more than there are', 5000, 4, 4],
  ['one fewer, when the last does not quite fit', 250, 3, 2],
])('shows %s', (_, room, total, shown) => {
  expect(rowsThatFit(room, 78, 12, total, 2)).toBe(shown);
});

test('shows two before the rows are drawn', () => {
  expect(rowsThatFit(600, 0, 0, 10, 2)).toBe(2);
});
