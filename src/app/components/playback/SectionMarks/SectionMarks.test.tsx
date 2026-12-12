import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { SectionMarks } from './SectionMarks';

const measure = (start: number, end: number) => ({ start, end, left: start, right: end, inner: 0, top: 40, gap: 10 });

test('marks only the measures in the section', () => {
  render(<SectionMarks from={100} to={300} measures={[0, 100, 200, 300].map((at) => measure(at, at + 100))} />);
  const marks = screen.getAllByTestId('section-mark');
  expect(marks.map((mark) => mark.style.left)).toEqual(['100px', '200px']);
  expect(marks[0]).toHaveStyle({ width: '100px', top: '30px', height: '60px' });
  expect(marks.map((mark) => mark.classList.contains('section-mark--first'))).toEqual([true, false]);
  expect(marks.map((mark) => mark.classList.contains('section-mark--last'))).toEqual([false, true]);
});

test('marks a long rest that the section is part of', () => {
  render(<SectionMarks from={100} to={200} measures={[measure(0, 400)]} />);
  expect(screen.getAllByTestId('section-mark')).toHaveLength(1);
});
