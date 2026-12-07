import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { fromFile } from '@/core/project/sources';
import { SUGGESTED_SONGS } from '@/core/songs/suggestions';
import { renderInApp } from '@/test/renderInApp';
import { ImportPage } from './ImportPage';

const file = new File(['x'], 'song.mp3');

test('starts with an audio file, a found song or a saved practice', async () => {
  const { user, store } = renderInApp(<ImportPage />);
  await user.upload(screen.getByLabelText('Choose audio file'), file);
  expect(store.process).toHaveBeenLastCalledWith(expect.objectContaining({ fileName: 'song.mp3' }));
  await user.click(screen.getByRole('button', { name: `Import ${SUGGESTED_SONGS[0].title}` }));
  expect(store.process).toHaveBeenLastCalledWith(
    expect.objectContaining({ title: SUGGESTED_SONGS[0].title, credit: expect.anything() }),
  );
  const practice = new File(['x'], 'song.counterpart');
  await user.upload(screen.getByLabelText('Open practice file'), practice);
  expect(store.openFile).toHaveBeenCalledExactlyOnceWith(practice);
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
