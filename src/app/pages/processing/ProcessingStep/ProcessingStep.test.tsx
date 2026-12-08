import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { ProcessingStep } from './ProcessingStep';

test.each([
  ['tools', '132 of 264 MB'],
  ['separate', 'Listened to 1:40 of 3:20'],
  ['notes', 'Listened to 1:40 of 3:20'],
  ['score', 'Finding the beat and bar lines'],
] as const)('explains what the "%s" step is doing', (step, detail) => {
  renderInApp(<ProcessingStep step={step} state="current" fraction={0.5} seconds={200} />);
  const item = screen.getByRole('listitem');
  expect(item).toHaveAttribute('aria-current', 'step');
  expect(item).toHaveTextContent(detail);
  expect(item).toHaveTextContent('50%');
});

test.each([
  ['done', 'Done'],
  ['waiting', 'Waiting'],
] as const)('keeps a %s step short', (state, text) => {
  renderInApp(<ProcessingStep step="notes" state={state} fraction={0.5} seconds={200} />);
  expect(screen.getByRole('listitem')).toHaveTextContent(`Find the notes in the melody${text}`);
  expect(screen.getByRole('listitem')).not.toHaveAttribute('aria-current');
});
