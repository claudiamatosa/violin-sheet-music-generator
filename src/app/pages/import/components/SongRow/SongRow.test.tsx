import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { SUGGESTED_SONGS } from '@/core/songs/suggestions';
import { fakeMedia } from '@/test/fakeMedia';
import { renderInApp } from '@/test/renderInApp';
import { SongRow } from './SongRow';

const song = { ...SUGGESTED_SONGS[0], title: 'hunter', artist: 'Ada', seconds: 189 };
const button = (name: string) => screen.getByRole('button', { name });
let media: ReturnType<typeof fakeMedia>;
beforeEach(() => {
  media = fakeMedia();
});
afterEach(() => vi.restoreAllMocks());

test('credits the song and links to its source', () => {
  renderInApp(<SongRow song={song} onImport={() => {}} />);
  expect(screen.getByRole('listitem')).toHaveTextContent('Ada · 3:09');
  expect(screen.getByText(song.licence)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'View source of hunter' })).toHaveAttribute('href', song.sourceUrl);
});

test('says when the artist is unknown', () => {
  renderInApp(<SongRow song={{ ...song, artist: '' }} onImport={() => {}} />);
  expect(screen.getByRole('listitem')).toHaveTextContent('Unknown artist');
});

test('imports the song', async () => {
  const onImport = vi.fn();
  const { user } = renderInApp(<SongRow song={song} onImport={onImport} />);
  await user.click(button('Import hunter'));
  expect(onImport).toHaveBeenCalledExactlyOnceWith(song);
});

test('plays and pauses, downloading nothing beforehand', async () => {
  const onPlay = vi.fn();
  const { user, container } = renderInApp(<SongRow song={song} onImport={() => {}} onPlay={onPlay} />);
  const audio = container.querySelector('audio')!;
  expect(audio).toHaveAttribute('preload', 'none');
  await user.click(button('Play hunter'));
  expect(audio.paused).toBe(false);
  expect(onPlay).toHaveBeenCalledExactlyOnceWith(audio);
  await user.click(button('Pause hunter'));
  expect(audio.paused).toBe(true);
  expect(button('Play hunter')).toBeInTheDocument();
});

test('says when the song cannot be played, and can try again', async () => {
  media.fails = true;
  const { user } = renderInApp(<SongRow song={song} onImport={() => {}} />);
  await user.click(button('Play hunter'));
  expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t play this song. Try again.');
  media.fails = false;
  await user.click(button('Play hunter'));
  expect(button('Pause hunter')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
