import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { ScoreChanges } from './ScoreChanges';

const button = (name: string) => screen.getByRole('button', { name });

test('has nothing to reset in a new score', () => {
  renderInApp(<ScoreChanges />, { open: sampleOpen() });
  expect(screen.getByText('As generated')).toBeInTheDocument();
  expect(button('Reset score')).toBeDisabled();
});

test('counts the changes, and leaves undo to Edit', () => {
  renderInApp(<ScoreChanges />, { open: { ...sampleOpen(), changes: 2, canUndo: true, canRedo: true } });
  expect(screen.getByText('2 changes')).toBeInTheDocument();
  expect(screen.getAllByRole('button')).toHaveLength(1);
});

test('asks before resetting', async () => {
  const { user, store } = renderInApp(<ScoreChanges />, { open: { ...sampleOpen(), changes: 1, canUndo: true } });
  await user.click(button('Reset score'));
  expect(store.resetScore).not.toHaveBeenCalled();
  await user.click(button('Keep changes'));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(store.resetScore).not.toHaveBeenCalled();
});
