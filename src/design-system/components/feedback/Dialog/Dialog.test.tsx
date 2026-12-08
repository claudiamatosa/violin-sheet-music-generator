import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { Dialog } from './Dialog';

function setUp() {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(
    <Dialog title="Delete it?" confirm="Delete" cancel="Keep" onConfirm={onConfirm} onCancel={onCancel}>
      This can’t be undone.
    </Dialog>,
  );
  return { onConfirm, onCancel, dialog: screen.getByRole('dialog', { name: 'Delete it?' }) };
}

test('explains the question and takes either answer', async () => {
  const { dialog, onConfirm, onCancel } = setUp();
  expect(dialog).toHaveAccessibleDescription('This can’t be undone.');
  await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
  expect(onConfirm).toHaveBeenCalledOnce();
  expect(onCancel).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Keep' }));
  expect(onCancel).toHaveBeenCalledOnce();
});

test('cancels with Escape or a click outside, but not inside', async () => {
  const { dialog, onCancel } = setUp();
  await userEvent.click(screen.getByText('This can’t be undone.'));
  expect(onCancel).not.toHaveBeenCalled();
  await userEvent.click(dialog);
  expect(onCancel).toHaveBeenCalledOnce();
  // Browsers send this for Escape.
  fireEvent(dialog, new Event('cancel'));
  expect(onCancel).toHaveBeenCalledTimes(2);
});
