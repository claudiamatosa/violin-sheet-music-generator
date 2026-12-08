import { screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { SongNameForm } from './SongNameForm';

const setUp = () => {
  const onSave = vi.fn();
  const onCancel = vi.fn();
  return { ...renderInApp(<SongNameForm title="Northbound" onSave={onSave} onCancel={onCancel} />), onSave, onCancel };
};

test('starts with the whole name selected, ready to replace', async () => {
  const { user, onSave } = setUp();
  expect(screen.getByRole('textbox', { name: 'Song name' })).toHaveFocus();
  await user.keyboard('  Slow version ');
  await user.click(screen.getByRole('button', { name: 'Save name' }));
  expect(onSave).toHaveBeenCalledExactlyOnceWith('Slow version');
});

test('keeps the old name rather than none', async () => {
  const { user, onSave } = setUp();
  await user.keyboard('   {Enter}');
  expect(onSave).toHaveBeenCalledExactlyOnceWith('Northbound');
});

test('cancels with the button or Escape', async () => {
  const { user, onSave, onCancel } = setUp();
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(onCancel).toHaveBeenCalledTimes(2);
  expect(onSave).not.toHaveBeenCalled();
});
