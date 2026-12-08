import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { DraftRest } from '../DraftRest/DraftRest';
import { DraftNote } from './DraftNote';

const draw = (shape: React.ReactNode) => render(<svg aria-hidden="true">{shape}</svg>).container;
const FLAG = 'path[stroke-width="0.22"]';
const THIN = 'path[stroke-width="0.13"]';

test.each([
  [16, { stem: 0, flags: 0, dots: 0, open: true }],
  [12, { stem: 1, flags: 0, dots: 1, open: true }],
  [8, { stem: 1, flags: 0, dots: 0, open: true }],
  [4, { stem: 1, flags: 0, dots: 0, open: false }],
  [3, { stem: 1, flags: 1, dots: 1, open: false }],
  [2, { stem: 1, flags: 1, dots: 0, open: false }],
  [1, { stem: 1, flags: 2, dots: 0, open: false }],
])('draws a note %s sixteenths long', (length, expected) => {
  const note = draw(<DraftNote length={length} height={0} />);
  expect({
    stem: note.querySelectorAll(THIN).length,
    flags: note.querySelectorAll(FLAG).length,
    dots: note.querySelectorAll('circle').length,
    open: note.querySelector('ellipse')!.getAttribute('fill') === 'none',
  }).toEqual(expected);
});

test('adds lines for notes above or below the staff', () => {
  const ledgers = (height: number) => draw(<DraftNote length={16} height={height} />).querySelectorAll(THIN).length;
  expect([5, 6, 8, -5, -6, -9].map(ledgers)).toEqual([0, 1, 2, 0, 1, 2]);
});

test('shows an accidental only when one was chosen', () => {
  const paths = (alter?: -1 | 0 | 1) =>
    draw(<DraftNote length={16} height={0} alter={alter} />).querySelectorAll('path');
  expect(paths()).toHaveLength(0);
  expect(paths(0)).toHaveLength(1);
});

test('draws each rest differently', () => {
  const shapes = [16, 8, 4, 2, 1].map((length) =>
    draw(<DraftRest length={length} />).innerHTML.replace(/data-shape="[^"]*"/, ''),
  );
  expect(new Set(shapes).size).toBe(5);
  expect(draw(<DraftRest length={6} />).querySelectorAll('circle')).toHaveLength(1);
});
