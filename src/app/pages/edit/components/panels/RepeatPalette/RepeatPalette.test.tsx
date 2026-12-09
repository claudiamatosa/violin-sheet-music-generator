import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { sampleOpen } from '@/test/projects';
import { renderWithEditor } from '@/test/renderWithEditor';
import { RepeatPalette } from './RepeatPalette';

test('adds signs to the whole measure of the selected note', async () => {
  const { press, changed } = renderWithEditor(
    (editor) => editor.item && <RepeatPalette editor={editor} item={editor.item} />,
    { selected: 20 * 240 },
  );
  expect(screen.getByText(/measure 2/)).toBeInTheDocument();
  await press('End repeat');
  expect(changed()!.signs).toEqual({ 1: ['repeat-end'] });
});

test('shows which signs a measure has, and takes them away', async () => {
  const { score } = sampleOpen();
  const { press, changed } = renderWithEditor(
    (editor) => editor.item && <RepeatPalette editor={editor} item={editor.item} />,
    { selected: 0, score: { ...score, signs: { 0: ['segno'] } } },
  );
  expect(screen.getByRole('button', { pressed: true })).toHaveAccessibleName('Sign (segno)');
  await press('Sign (segno)');
  expect(changed()!.signs).toEqual({});
});
