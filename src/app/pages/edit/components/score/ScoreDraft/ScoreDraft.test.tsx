import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { Draft } from '@/app/pages/edit/useScoreEditor';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { ScoreDraft } from './ScoreDraft';

const measures = [{ start: 0, end: 3840, left: 0, right: 160, inner: 0, top: 100, gap: 10 }];
const show = (draft: Partial<Draft>) =>
  renderInApp(
    <ScoreDraft
      draft={{ kind: 'note', start: 960, length: 960, place: 34, ...draft }}
      measures={measures}
      anchors={[]}
    />,
    { open: sampleOpen() },
  ).container;

test('names the pitch and place of a new note', () => {
  show({});
  expect(screen.getByRole('status')).toHaveTextContent('B4, Measure 1 · Beat 2');
});

test('keeps rests on the middle line, wherever the pointer is', () => {
  const svg = (container: HTMLElement) => container.querySelector('svg')!;
  const high = show({ kind: 'rest', place: 40 });
  expect(svg(high).style.top).toBe(svg(show({ kind: 'rest', place: 30 })).style.top);
  expect(svg(high).querySelector('[data-shape=rest-4]')).not.toBeNull();
});

test('shows nothing outside the score', () => {
  expect(show({ start: 99 * 240 })).toBeEmptyDOMElement();
});
