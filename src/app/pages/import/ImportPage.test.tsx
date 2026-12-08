import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { fromFile } from '@/core/project/sources';
import { renderInApp } from '@/test/renderInApp';
import { ImportPage } from './ImportPage';

const file = new File(['x'], 'song.mp3');

test('starts with an audio file or a saved file', async () => {
  const { user, store } = renderInApp(<ImportPage />);
  await user.upload(screen.getByLabelText('Choose audio file'), file);
  expect(store.process).toHaveBeenLastCalledWith(expect.objectContaining({ fileName: 'song.mp3' }));
  const practice = new File(['x'], 'song.counterpoint');
  await user.upload(screen.getByLabelText('Open saved project'), practice);
  expect(store.openFile).toHaveBeenCalledExactlyOnceWith(practice);
});

test('shows the latest songs, with a way to the rest', async () => {
  const song = (title: string) => ({ id: title, title, duration: 1, changes: 0, changedAt: 0, bytes: 0 });
  const { user, path } = renderInApp(<ImportPage />, { songs: ['One', 'Two', 'Three'].map(song) });
  expect(screen.getByRole('heading', { name: 'Two' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Three' })).not.toBeInTheDocument();
  await user.click(screen.getByRole('link', { name: 'See all 3 songs' }));
  expect(path()).toBe('/songs');
});

test('leaves a missing song to the songs page', () => {
  renderInApp(<ImportPage />, { problem: { reason: 'song-not-found' }, songs: [] });
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /See/ })).not.toBeInTheDocument();
});

test('offers the same song again when that could work', async () => {
  const retry = fromFile(file);
  const { user, store } = renderInApp(<ImportPage />, { problem: { reason: 'download', retry } });
  expect(screen.getByRole('alert')).toHaveTextContent('The audio tools didn’t download');
  await user.click(screen.getByRole('button', { name: 'Try again' }));
  expect(store.process).toHaveBeenCalledExactlyOnceWith(retry);
});

test('asks for another song when the same one would fail again', async () => {
  const { user, store } = renderInApp(<ImportPage />, { problem: { reason: 'no-melody' } });
  expect(screen.getByRole('alert')).toHaveTextContent('We couldn’t find a clear melody');
  expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  await user.upload(screen.getByLabelText('Choose another file'), file);
  expect(store.process).toHaveBeenCalledOnce();
});
