import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { ScoreHistory } from './ScoreHistory';

const button = (name: string) => screen.getByRole('button', { name });

test('has nothing to undo in a new score', () => {
  renderInApp(<ScoreHistory />, { open: sampleOpen() });
  expect(screen.getByText('As generated')).toBeInTheDocument();
  for (const name of ['Undo', 'Redo', 'Reset score']) expect(button(name)).toBeDisabled();
});

test('steps through changes', async () => {
  const open = { ...sampleOpen(), changes: 2, canUndo: true, canRedo: true };
  const { user, store } = renderInApp(<ScoreHistory />, { open });
  expect(screen.getByText('2 changes')).toBeInTheDocument();
  await user.click(button('Undo'));
  await user.click(button('Redo'));
  expect(store.undo).toHaveBeenCalledOnce();
  expect(store.redo).toHaveBeenCalledOnce();
});

test('asks before resetting', async () => {
  const { user, store } = renderInApp(<ScoreHistory />, { open: { ...sampleOpen(), changes: 1, canUndo: true } });
  await user.click(button('Reset score'));
  expect(store.resetScore).not.toHaveBeenCalled();
  await user.click(button('Keep changes'));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('can undo a reset', () => {
  renderInApp(<ScoreHistory />, { open: { ...sampleOpen(), changes: 0, canUndo: true } });
  expect(button('Undo')).toBeEnabled();
  expect(button('Reset score')).toBeDisabled();
});
