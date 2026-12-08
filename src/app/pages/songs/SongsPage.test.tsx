import { screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { SongsPage } from './SongsPage';

const songs = ['Northbound', 'Paper Boats'].map((title, i) => ({
  id: title,
  title,
  duration: 100,
  changes: i,
  changedAt: 0,
  bytes: 40_000_000,
}));

test('lists saved songs and the space they take', () => {
  const { store } = renderInApp(<SongsPage />, { songs });
  expect(store.readSongs).toHaveBeenCalledOnce();
  expect(screen.getAllByRole('listitem').filter((i) => i.closest('[aria-label="Your songs"]'))).toHaveLength(2);
  expect(screen.getByText('2 songs use 80 MB')).toBeInTheDocument();
});

test('leads to the import page when there are none', async () => {
  const { user, path } = renderInApp(<SongsPage />, { songs: [], path: '/songs' });
  expect(screen.getByText('No songs yet')).toBeInTheDocument();
  await user.click(screen.getByRole('link', { name: 'Add a song' }));
  expect(path()).toBe('/');
});

test('does not claim there are none while still looking', () => {
  renderInApp(<SongsPage />);
  expect(screen.queryByText('No songs yet')).not.toBeInTheDocument();
});

test('explains when a song from a link is not here, and opens its file instead', async () => {
  const { user, store } = renderInApp(<SongsPage />, { songs, problem: { reason: 'song-not-found' } });
  const notice = screen.getByRole('alert');
  expect(notice).toHaveTextContent('That song isn’t in this browser');
  const file = new File([], 'song.counterpoint');
  await user.upload(within(notice).getByLabelText('Open saved project'), file);
  expect(store.openFile).toHaveBeenCalledExactlyOnceWith(file);
});
