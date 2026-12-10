import { screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { withTriplet } from '@/test/projects';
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

describe('a note in a triplet', () => {
  const start = 3840 + 1920 + 320;
  const setUpTriplet = (at = start) => {
    const onPlayFrom = vi.fn();
    return renderWithEditor((editor) => <NotePanel editor={editor} onPlayFrom={onPlayFrom} />, {
      selected: at,
      ...withTriplet(),
    });
  };

  test('says it is in a triplet, and keeps its place and length', () => {
    setUpTriplet();
    const panel = screen.getByRole('region', { name: 'Selected note' });
    expect(panel).toHaveTextContent('Measure 2 · Beat 3 · In a triplet');
    expect(panel).toHaveTextContent(
      'This note is part of a triplet, so its length stays as written. If the triplet was read wrongly, remove it.',
    );
    for (const name of ['Earlier', 'Later', 'Shorter', 'Longer'])
      expect(screen.getByRole('button', { name })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Higher' })).toBeEnabled();
    expect(screen.getByText('Eighth note')).toBeInTheDocument();
  });

  test('turns the triplet into plain notes', async () => {
    const { press, changed } = setUpTriplet();
    await press('Remove triplet');
    expect(changed()!.tuplets ?? []).toEqual([]);
    expect(
      changed()!
        .notes.filter((n) => n.start >= 5760)
        .slice(0, 3)
        .map((n) => [n.start, n.length]),
    ).toEqual([
      [5760, 480],
      [6240, 480],
      [6720, 480],
    ]);
  });

  test('counts the grace notes before a note', () => {
    setUpTriplet(3840 + 1920 + 640);
    expect(screen.getByRole('region', { name: 'Selected note' })).toHaveTextContent('With 1 grace note');
  });
});
