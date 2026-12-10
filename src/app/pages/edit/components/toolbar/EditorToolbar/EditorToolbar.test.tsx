import { screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { withTriplet } from '@/test/projects';
import { renderWithEditor } from '@/test/renderWithEditor';
import { EditorToolbar } from './EditorToolbar';

const setUp = (selected?: number) => renderWithEditor((editor) => <EditorToolbar editor={editor} />, { selected });
const tool = (name: string) => screen.getByRole('button', { name });

test('has nothing to change until something is selected', () => {
  setUp();
  for (const name of ['Undo', 'Redo', 'Quarter note', 'Dotted', 'Sharp', 'Tie to next note', 'Delete'])
    expect(tool(name)).toBeDisabled();
  expect(tool('Select')).toHaveAttribute('aria-pressed', 'true');
});

test('shows and changes the length of the selected note', async () => {
  const { press, changed } = setUp(0);
  expect(tool('Quarter note')).toHaveAttribute('aria-pressed', 'true');
  await press('Half note');
  expect(changed()!.notes[0].length).toBe(1920);
});

test('is always in one mode, and shows rests while adding them', async () => {
  const { press } = setUp(0);
  const modes = within(screen.getByRole('group', { name: 'What clicking the score does' }));
  for (const mode of ['Add note', 'Add rest', 'Select']) {
    await press(mode);
    expect(modes.getByRole('button', { pressed: true })).toHaveAccessibleName(mode);
    expect(Boolean(screen.queryByRole('button', { name: 'Quarter rest' }))).toBe(mode === 'Add rest');
  }
});

test('keeps the lengths of a note in a triplet as written', () => {
  renderWithEditor((editor) => <EditorToolbar editor={editor} />, { selected: 5760, ...withTriplet() });
  for (const name of ['Whole note', 'Half note', 'Quarter note', 'Eighth note', 'Sixteenth note', 'Dotted'])
    expect(tool(name)).toBeDisabled();
  expect(tool('Sharp')).toBeEnabled();
  expect(tool('Delete')).toBeEnabled();
  // A triplet eighth is drawn as an eighth.
  expect(tool('Eighth note')).toHaveAttribute('aria-pressed', 'true');
});

test('keeps the lengths of a note being added into a triplet', async () => {
  const { press } = renderWithEditor((editor) => <EditorToolbar editor={editor} />, {
    selected: 5760,
    ...withTriplet(),
  });
  await press('Add note');
  expect(tool('Quarter note')).toBeDisabled();
  expect(tool('Dotted')).toBeDisabled();
});
