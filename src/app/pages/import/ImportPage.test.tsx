import { screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { fromFile } from '@/core/project/sources';
import { renderInApp } from '@/test/renderInApp';
import { ImportPage } from './ImportPage';

const file = new File(['x'], 'song.mp3');

test('starts with an audio file or a saved file', async () => {
  const { user, store } = renderInApp(<ImportPage />);
  await user.upload(screen.getByLabelText('Choose a file'), file);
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

test('needs no way to the rest when every song is shown', () => {
  const song = (title: string) => ({ id: title, title, duration: 1, changes: 0, changedAt: 0, bytes: 0 });
  renderInApp(<ImportPage />, { songs: ['One', 'Two'].map(song) });
  expect(within(screen.getByRole('list', { name: 'Your songs' })).getAllByRole('listitem')).toHaveLength(2);
  expect(screen.queryByRole('link', { name: /See/ })).not.toBeInTheDocument();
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

const slowly = { speed: vi.fn(async () => 'slow' as const) };
const SLOW_TEXT =
  'Turning on WebGPU in the settings of your browser will make the creation of the score faster. If not, you can still proceed, but it will be considerably slower.';

test('warns before making a score slowly', async () => {
  const { user, store } = renderInApp(<ImportPage />, slowly);
  await user.upload(screen.getByLabelText('Choose a file'), file);
  const notice = await screen.findByRole('alert');
  expect(notice).toHaveTextContent('Making the score here will be slow');
  expect(notice).toHaveTextContent(SLOW_TEXT);
  expect(store.process).not.toHaveBeenCalled();
});

test('makes it anyway when asked', async () => {
  const { user, store } = renderInApp(<ImportPage />, slowly);
  await user.upload(screen.getByLabelText('Choose a file'), file);
  await user.click(await screen.findByRole('button', { name: 'Make it anyway' }));
  expect(store.process).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ fileName: 'song.mp3', allowSlow: true }),
  );
});

test('asks again for another recording', async () => {
  const { user, store } = renderInApp(<ImportPage />, slowly);
  await user.upload(screen.getByLabelText('Choose a file'), file);
  await screen.findByRole('alert');
  await user.upload(screen.getByLabelText('Choose another file'), new File(['y'], 'other.wav'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Making the score here will be slow');
  expect(store.process).not.toHaveBeenCalled();
});

test('opens sheet music without asking', async () => {
  const { user, store } = renderInApp(<ImportPage />, slowly);
  await user.upload(screen.getByLabelText('Choose a file'), new File(['<score-partwise/>'], 'tune.musicxml'));
  expect(store.process).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ fileName: 'tune.musicxml' }));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('starts at once with WebGPU', async () => {
  const { user, store } = renderInApp(<ImportPage />);
  await user.upload(screen.getByLabelText('Choose a file'), file);
  expect(store.process).toHaveBeenCalledExactlyOnceWith(expect.not.objectContaining({ allowSlow: true }));
});

test('says when scores can’t be made in this browser at all', async () => {
  const { user, store } = renderInApp(<ImportPage />, { speed: vi.fn(async () => 'none' as const) });
  await user.upload(screen.getByLabelText('Choose a file'), file);
  expect(await screen.findByRole('alert')).toHaveTextContent('Scores can’t be made in this browser');
  expect(screen.queryByRole('button', { name: 'Make it anyway' })).not.toBeInTheDocument();
  expect(store.process).not.toHaveBeenCalled();
  await user.upload(screen.getByLabelText('Choose another file'), new File(['<score-partwise/>'], 'tune.musicxml'));
  expect(store.process).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ fileName: 'tune.musicxml' }));
});

test('warns that a page may be hard to read, and reads it anyway when asked', async () => {
  const readAnyway = vi.fn();
  const { user } = renderInApp(<ImportPage />, { hardToRead: 'scan.pdf', readAnyway });
  expect(screen.getByRole('heading', { name: 'This page may be hard to read' })).toBeInTheDocument();
  expect(screen.getByText(/scan\.pdf is small or blurry/)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Read it anyway' }));
  expect(readAnyway).toHaveBeenCalledOnce();
});

test('reads a PDF, and several pictures as one piece in name order', async () => {
  const { user, store } = renderInApp(<ImportPage />);
  await user.upload(screen.getByLabelText('Choose a file'), new File(['%PDF-'], 'tune.pdf'));
  expect(store.process).toHaveBeenLastCalledWith(expect.objectContaining({ fileName: 'tune.pdf' }));
  const pages = ['page-10.png', 'page-2.png', 'page-1.png'].map((name) => new File(['x'], name));
  await user.upload(screen.getByLabelText('Choose a file'), pages);
  const last = vi.mocked(store.process).mock.lastCall![0];
  expect(last.files!.map((f: File) => f.name)).toEqual(['page-1.png', 'page-2.png', 'page-10.png']);
  expect(last.title).toBe('page-1');
});

test('says scores can’t be made here even after a page that is hard to read', async () => {
  const { user } = renderInApp(<ImportPage />, { hardToRead: 'scan.pdf', speed: vi.fn(async () => 'none' as const) });
  await user.upload(screen.getByLabelText('Choose another file'), file);
  expect(await screen.findByRole('alert')).toHaveTextContent('Scores can’t be made in this browser');
});

test('takes several pictures again after a failure', async () => {
  const { user, store } = renderInApp(<ImportPage />, { problem: { reason: 'no-music', sheet: true } });
  const pages = [new File(['x'], 'page-1.png'), new File(['x'], 'page-2.png')];
  await user.upload(screen.getByLabelText('Choose another file'), pages);
  expect(vi.mocked(store.process).mock.lastCall![0].files).toHaveLength(2);
});
