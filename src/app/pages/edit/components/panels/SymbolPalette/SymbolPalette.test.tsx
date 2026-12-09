import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { sampleOpen } from '@/test/projects';
import { renderWithEditor } from '@/test/renderWithEditor';
import { SymbolPalette } from './SymbolPalette';

const isDisabled = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name }).disabled;

test.each([
  ['Hold', { marks: ['hold'] }],
  ['Third finger', { finger: 3 }],
  ['Loud', { loudness: 'f' }],
  ['Slur', { spans: { slur: 960 } }],
])('adds %s to the selected note', async (name, expected) => {
  const { press, changed } = renderWithEditor((editor) => <SymbolPalette editor={editor} />, { selected: 0 });
  await press(name);
  expect(changed()!.notes[0]).toMatchObject(expected);
});

test('offers a rest only what it can have', () => {
  const { score } = sampleOpen();
  const withRest = { ...score, notes: score.notes.slice(1), rests: [{ start: 0, length: 960 }] };
  renderWithEditor((editor) => <SymbolPalette editor={editor} />, { selected: 0, score: withRest });
  expect(['Hold', 'Break', 'Breath', 'Loud', 'Slur'].map(isDisabled)).toEqual([false, false, true, true, true]);
});

test('cannot start a slur on the last note', () => {
  const last = sampleOpen().score.notes.at(-1)!.start;
  renderWithEditor((editor) => <SymbolPalette editor={editor} />, { selected: last });
  expect(['Slur', 'Loud'].map(isDisabled)).toEqual([true, false]);
});
