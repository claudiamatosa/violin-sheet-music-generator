import { screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { ChangeStatus } from './ChangeStatus';

test('has nothing to reset before the first change', () => {
  renderInApp(<ChangeStatus />, { open: sampleOpen() });
  expect(screen.getByTestId('changes')).toHaveTextContent('No changes yet');
  expect(screen.getByRole('button', { name: 'Reset score' })).toBeDisabled();
});

test('counts changes, and resets them only after asking', async () => {
  const { user, store } = renderInApp(<ChangeStatus />, { open: { ...sampleOpen(), changes: 2 } });
  expect(screen.getByTestId('changes')).toHaveTextContent('2 changes');
  await user.click(screen.getByRole('button', { name: 'Reset score' }));
  expect(store.resetScore).not.toHaveBeenCalled();
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Reset score' }));
  expect(store.resetScore).toHaveBeenCalledOnce();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
