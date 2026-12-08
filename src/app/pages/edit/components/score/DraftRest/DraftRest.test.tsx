import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { DraftRest } from './DraftRest';

const draw = (length: number) =>
  render(
    <svg aria-hidden="true">
      <DraftRest length={length} />
    </svg>,
  ).container;

test('draws each rest differently', () => {
  const shapes = [16, 8, 4, 2, 1].map((length) => draw(length).innerHTML.replace(/data-shape="[^"]*"/, ''));
  expect(new Set(shapes).size).toBe(5);
});

test('adds a dot to dotted rests', () => {
  expect(draw(4).querySelectorAll('circle')).toHaveLength(0);
  expect(draw(6).querySelectorAll('circle')).toHaveLength(1);
});
