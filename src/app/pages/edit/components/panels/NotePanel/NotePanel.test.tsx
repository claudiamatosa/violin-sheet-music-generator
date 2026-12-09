import { screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { renderWithEditor } from '@/test/renderWithEditor';
import { NotePanel } from './NotePanel';

const setUp = (selected?: number) => {
  const onPlayFrom = vi.fn();
  return {
    ...renderWithEditor((editor) => <NotePanel editor={editor} onPlayFrom={onPlayFrom} />, { selected }),
    onPlayFrom,
  };
};

test('explains the keyboard when nothing is selected', () => {
  setUp();
  expect(screen.getByRole('region', { name: 'No note selected' })).toHaveTextContent('Go to another note');
});

test('describes the selected note, and changes it', async () => {
  const { press, changed, onPlayFrom } = setUp(960);
  expect(screen.getByRole('region', { name: 'Selected note' })).toHaveTextContent('Measure 1 · Beat 2');
  await press('Play from here');
  expect(onPlayFrom).toHaveBeenCalledWith(960);
  await press('Higher');
  expect(changed()!.notes[1].midi).toBe(71);
});

test('shows one tab at a time', async () => {
  const { user } = setUp(0);
  for (const [tab, group] of [
    ['Symbols', 'Fingering'],
    ['Repeats', 'Jumps'],
  ]) {
    await user.click(screen.getByRole('tab', { name: tab }));
    expect(screen.getByRole('group', { name: group })).toBeInTheDocument();
    expect(screen.queryByText('Pitch')).not.toBeInTheDocument();
  }
});
