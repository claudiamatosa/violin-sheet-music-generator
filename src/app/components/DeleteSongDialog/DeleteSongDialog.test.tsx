import { screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { DeleteSongDialog } from './DeleteSongDialog';

test('names the song and what deleting means', async () => {
  const onDelete = vi.fn();
  const onCancel = vi.fn();
  const { user } = renderInApp(<DeleteSongDialog title="Northbound" onDelete={onDelete} onCancel={onCancel} />);
  expect(screen.getByRole('dialog', { name: 'Delete Northbound?' })).toHaveTextContent('You can’t undo this');
  await user.click(screen.getByRole('button', { name: 'Keep song' }));
  expect(onDelete).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Delete song' }));
  expect(onDelete).toHaveBeenCalledOnce();
  expect(onCancel).toHaveBeenCalledOnce();
});
