import { expect, test } from 'vitest';
import { sampleOpen } from '@/test/projects';
import { perform } from './performance';
import { sectionTimes } from './section';

const { score, performance, project } = sampleOpen();

test('finds when measures are heard', () => {
  const times = sectionTimes({ first: 2, last: 3 }, score, performance)!;
  expect(times.from).toBeCloseTo(4);
  expect(times.to).toBeCloseTo(8, 2);
});

test('includes a repeat inside the section', () => {
  const repeated = { ...score, signs: { 2: ['repeat-start' as const], 3: ['repeat-end' as const] } };
  const played = perform(repeated, project.grid, project.duration, true);
  const times = sectionTimes({ first: 1, last: 4 }, repeated, played)!;
  // Measures 2, 3, 4, 3, 4 and 5, of two seconds each.
  expect(times.to - times.from).toBeCloseTo(12, 2);
});

test('stops where the recording does', () => {
  expect(sectionTimes({ first: 7, last: 7 }, score, { ...performance, duration: 15 })!.to).toBe(15);
  expect(sectionTimes({ first: 7, last: 7 }, score, { ...performance, duration: 10 })).toBeUndefined();
});
