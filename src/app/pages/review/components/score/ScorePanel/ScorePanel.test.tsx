import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { sampleOpen, sheetProject } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { ScorePanel } from './ScorePanel';

test('previews the score and changes its difficulty', async () => {
  const { user, store } = renderInApp(<ScorePanel />, { open: sampleOpen() });
  expect(screen.getByRole('img', { name: 'Score preview, measures 1 to 8' })).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: 'Beginner' })).toBeChecked();
  await user.click(screen.getByRole('radio', { name: 'Expert' }));
  expect(store.changeSettings).toHaveBeenCalledExactlyOnceWith({ difficulty: 'Expert' });
});

test('puts editing on a line of its own, before practice', () => {
  renderInApp(<ScorePanel />, { open: sampleOpen(), path: '/review' });
  const [edit, practice] = screen.getAllByRole('link');
  expect(edit).toHaveAccessibleName('Edit');
  expect(practice).toHaveAccessibleName('Practice');
  expect(edit.parentElement).not.toBe(practice.parentElement);
});

test('leads to practicing the score', async () => {
  const { user, path } = renderInApp(<ScorePanel />, { open: sampleOpen(), path: '/review' });
  await user.click(screen.getByRole('link', { name: /^Practice/ }));
  expect(path()).toBe('/songs/winter/practice');
});

test('shows a score from sheet music as written, with no difficulty to choose', () => {
  renderInApp(<ScorePanel />, { open: sampleOpen({}, sheetProject()) });
  expect(screen.queryByRole('radio', { name: 'Beginner' })).not.toBeInTheDocument();
  expect(screen.queryByText('Difficulty')).not.toBeInTheDocument();
  expect(screen.getByText('As read')).toBeInTheDocument();
  expect(screen.getByText('Violin part, as written')).toBeInTheDocument();
});
