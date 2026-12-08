import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { SavedSong } from '@/core/project/library';
import { renderInApp } from '@/test/renderInApp';
import { SongRow } from './SongRow';

const song: SavedSong = {
  id: 'a',
  title: 'Northbound',
  duration: 198,
  changes: 2,
  changedAt: new Date(2026, 11, 8, 14, 20).getTime(),
  bytes: 70_000_000,
};
beforeEach(() => void vi.setSystemTime(new Date(2026, 11, 8, 18)));
afterEach(() => void vi.useRealTimers());

test.each([
  [song, /3:18 · 2 changes · Today, 2:20\sPM · 70 MB/],
  [{ ...song, changes: 0, changedAt: new Date(2026, 11, 7, 23, 59).getTime() }, /As generated · Yesterday, 11:59/],
  [{ ...song, changedAt: new Date(2026, 11, 2).getTime() }, /2 changes · December 2 · 70 MB/],
])('describes the song', (saved, text) => {
  renderInApp(<SongRow song={saved} />);
  expect(screen.getByText(text)).toBeInTheDocument();
});

test('opens the song at its own address', async () => {
  const { user, path } = renderInApp(<SongRow song={song} />);
  await user.click(screen.getByRole('link', { name: 'Open Northbound' }));
  expect(path()).toBe('/songs/a/review');
});

test('renames with the keyboard alone', async () => {
  const { user, store } = renderInApp(<SongRow song={song} />);
  await user.click(screen.getByRole('button', { name: 'Rename Northbound' }));
  await user.keyboard('  Slow version {Enter}');
  expect(store.renameSong).toHaveBeenCalledWith('a', 'Slow version');
  expect(screen.getByRole('button', { name: 'Rename Northbound' })).toHaveFocus();
});

test.each(['{Escape}', '{Backspace}{Enter}', '{Enter}'])('keeps the name after %s', async (keys) => {
  const { user, store } = renderInApp(<SongRow song={song} />);
  await user.click(screen.getByRole('button', { name: 'Rename Northbound' }));
  await user.keyboard(keys);
  expect(store.renameSong).not.toHaveBeenCalled();
  expect(screen.getByRole('heading', { name: 'Northbound' })).toBeInTheDocument();
});

test('asks before deleting', async () => {
  const { user, store } = renderInApp(<SongRow song={song} />);
  const ask = () => user.click(screen.getByRole('button', { name: 'Delete Northbound' }));
  await ask();
  await user.click(screen.getByRole('button', { name: 'Keep song' }));
  expect(store.deleteSong).not.toHaveBeenCalled();
  await ask();
  await user.click(screen.getByRole('button', { name: 'Delete song' }));
  expect(store.deleteSong).toHaveBeenCalledExactlyOnceWith('a');
});
