import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { ScorePanel } from './ScorePanel';

test('previews the score and changes its difficulty', async () => {
  const { user, store } = renderInApp(<ScorePanel />, { open: sampleOpen() });
  expect(screen.getByRole('img', { name: 'Score preview, measures 1 to 8' })).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: 'Beginner' })).toBeChecked();
  await user.click(screen.getByRole('radio', { name: 'Expert' }));
  expect(store.changeSettings).toHaveBeenCalledExactlyOnceWith({ difficulty: 'Expert' });
});

test('leads to practicing the score', async () => {
  const { user, path } = renderInApp(<ScorePanel />, { open: sampleOpen(), path: '/review' });
  await user.click(screen.getByRole('link', { name: /Practice score/ }));
  expect(path()).toBe('/songs/winter/practice');
});
