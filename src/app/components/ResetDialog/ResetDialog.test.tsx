import { screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { ResetDialog } from './ResetDialog';

test('names the difficulty it resets, and only resets when told to', async () => {
  const onClose = vi.fn();
  const { user, store } = renderInApp(<ResetDialog onClose={onClose} />, { open: sampleOpen() });
  expect(screen.getByRole('dialog')).toHaveTextContent('The Beginner score goes back');
  await user.click(screen.getByRole('button', { name: 'Keep changes' }));
  expect(store.resetScore).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Reset score' }));
  expect(store.resetScore).toHaveBeenCalledOnce();
  expect(onClose).toHaveBeenCalledTimes(2);
});
