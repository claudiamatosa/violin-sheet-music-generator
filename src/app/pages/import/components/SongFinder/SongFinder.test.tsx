import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { searchSongs } from '@/core/songs/openverse';
import { SUGGESTED_SONGS } from '@/core/songs/suggestions';
import { fakeMedia } from '@/test/fakeMedia';
import { renderInApp } from '@/test/renderInApp';
import { SongFinder } from './SongFinder';

vi.mock('@/core/songs/openverse', async (original) => ({
  ...(await original<typeof import('@/core/songs/openverse')>()),
  searchSongs: vi.fn(),
}));
const search = vi.mocked(searchSongs);
const song = (title: string) => ({ ...SUGGESTED_SONGS[0], id: title, title });
const titles = () =>
  within(screen.getByRole('list'))
    .getAllByRole('button', { name: /^Import/ })
    .map((b) => b.getAttribute('aria-label')!.slice(7));
const suggested = SUGGESTED_SONGS.map((s) => s.title);
const setUp = () => {
  const onImport = vi.fn();
  const view = renderInApp(<SongFinder onImport={onImport} />);
  const find = async (text: string) => {
    await view.user.clear(screen.getByRole('searchbox'));
    await view.user.type(screen.getByRole('searchbox'), `${text}{Enter}`);
  };
  return { ...view, onImport, find };
};
beforeEach(() => {
  fakeMedia();
  search.mockReset();
});
afterEach(() => vi.restoreAllMocks());

test('suggests songs before any search', () => {
  setUp();
  expect(titles()).toEqual(suggested);
  expect(search).not.toHaveBeenCalled();
});

test('shows results, then more of them', async () => {
  const { user, find, onImport } = setUp();
  search.mockResolvedValueOnce({ songs: [song('One')], hasMore: true });
  await find('winter');
  expect(titles()).toEqual(['One']);
  expect(screen.queryByText('Suggested songs')).not.toBeInTheDocument();
  search.mockResolvedValueOnce({ songs: [song('Two')], hasMore: false });
  await user.click(screen.getByRole('button', { name: 'Show more results' }));
  expect(titles()).toEqual(['One', 'Two']);
  expect(screen.queryByRole('button', { name: 'Show more results' })).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Import Two' }));
  expect(onImport).toHaveBeenCalledWith(song('Two'));
});

test('waits for a search to finish before allowing another', async () => {
  const { find } = setUp();
  search.mockReturnValue(new Promise(() => {}));
  await find('winter');
  expect(screen.getByText('Searching for songs…')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled();
});

test('falls back to suggestions when nothing is found', async () => {
  const { find } = setUp();
  search.mockResolvedValue({ songs: [], hasMore: false });
  await find('zzz');
  expect(screen.getByText('No songs found')).toBeInTheDocument();
  expect(titles()).toEqual(suggested);
});

test('tries the same search again after a failure', async () => {
  const { user, find } = setUp();
  search.mockRejectedValueOnce(new Error('503'));
  await find('winter');
  expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t reach the song library');
  search.mockResolvedValueOnce({ songs: [song('One')], hasMore: false });
  await user.click(screen.getByRole('button', { name: 'Try again' }));
  expect(titles()).toEqual(['One']);
  expect(search.mock.lastCall!.slice(0, 2)).toEqual(['winter', 1]);
});

test('browses by mood and back', async () => {
  const { user } = setUp();
  search.mockResolvedValue({ songs: [song('Slow')], hasMore: false });
  await user.click(screen.getByRole('radio', { name: 'Ballads' }));
  expect(search.mock.lastCall![0]).toBe('ballad');
  expect(titles()).toEqual(['Slow']);
  expect(screen.getByRole('radio', { name: 'Ballads' })).toBeChecked();
  await user.click(screen.getByRole('radio', { name: 'All' }));
  expect(titles()).toEqual(suggested);
});

test('returns to the suggestions after an empty search', async () => {
  const { find } = setUp();
  search.mockResolvedValue({ songs: [song('One')], hasMore: false });
  await find('winter');
  await find(' ');
  expect(titles()).toEqual(suggested);
});

test('plays one song at a time', async () => {
  const { user } = setUp();
  await user.click(screen.getByRole('button', { name: `Play ${suggested[0]}` }));
  await user.click(screen.getByRole('button', { name: `Play ${suggested[1]}` }));
  expect(screen.getAllByRole('button', { name: /^Pause/ }).map((b) => b.getAttribute('aria-label'))).toEqual([
    `Pause ${suggested[1]}`,
  ]);
});
