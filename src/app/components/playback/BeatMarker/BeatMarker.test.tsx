import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { BeatMarker } from './BeatMarker';

const measures = [
  { start: 0, end: 16, left: 0, inner: 0, right: 200, top: 100, gap: 10 },
  { start: 16, end: 32, left: 200, inner: 200, right: 400, top: 100, gap: 10 },
];
/** One long note in the first measure, and quarters in the second. */
const anchors = [{ start: 0, x: 40 }, ...[16, 20, 24, 28].map((start, i) => ({ start, x: 240 + i * 40 }))];
const marker = (position: number) => {
  const { unmount } = render(<BeatMarker position={position} measures={measures} anchors={anchors} />);
  const element = screen.queryByTestId('beat-marker');
  const result = element && `beat ${element.dataset.beat}: ${element.style.left} + ${element.style.width}`;
  unmount();
  return result;
};

test('covers one beat at a time', () => {
  expect(marker(16)).toBe('beat 1: 230px + 40px');
  expect(marker(19.9)).toBe('beat 1: 230px + 40px');
  expect(marker(20)).toBe('beat 2: 270px + 40px');
  expect(marker(31)).toBe('beat 4: 350px + 50px');
});

test('keeps counting during a long note', () => {
  expect([0, 4, 8, 12].map((p) => marker(p)?.split(':')[0])).toEqual(['beat 1', 'beat 2', 'beat 3', 'beat 4']);
  expect(marker(8)).toBe('beat 3: 110px + 40px');
});

test('divides an empty measure equally', () => {
  const rest = [{ start: 0, x: 100, isRest: true }];
  const widths = [0, 4, 8, 12].map((position) => {
    const { unmount } = render(<BeatMarker position={position} measures={measures} anchors={rest} />);
    const { left, width } = screen.getByTestId('beat-marker').style;
    unmount();
    return `${left} + ${width}`;
  });
  expect(widths).toEqual(['0px + 50px', '50px + 50px', '100px + 50px', '150px + 50px']);
});

test('disappears outside the score', () => {
  expect(marker(99)).toBeNull();
});
