import { screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { download } from '@/shared/download';
import { sampleCredit, sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { scorePdf } from '../../scorePdf';
import { ScoreExports } from './ScoreExports';

vi.mock('@/shared/download', () => ({ download: vi.fn() }));
vi.mock('../../scorePdf', () => ({ scorePdf: vi.fn() }));
const pdf = () => screen.getByRole('button', { name: 'Download PDF' });
beforeEach(() => void vi.clearAllMocks());

test('names files after the song and difficulty', async () => {
  const settings = { difficulty: 'Expert', accompaniment: 'none', position: 0 } as const;
  const { user } = renderInApp(<ScoreExports />, { open: sampleOpen({ settings }) });
  await user.click(screen.getByRole('button', { name: 'MusicXML' }));
  expect(download).toHaveBeenLastCalledWith('winter-song-expert.musicxml', expect.any(Blob));
  const made = new Blob();
  vi.mocked(scorePdf).mockResolvedValue(made);
  await user.click(pdf());
  expect(download).toHaveBeenLastCalledWith('winter-song-expert.pdf', made);
  expect(vi.mocked(scorePdf).mock.lastCall![1]).toBeUndefined();
});

test('prints the credit that the licence asks for', async () => {
  const { user } = renderInApp(<ScoreExports />, { open: sampleOpen({ credit: { ...sampleCredit, artist: '' } }) });
  await user.click(pdf());
  expect(vi.mocked(scorePdf).mock.lastCall![1]).toBe(
    'Song by Unknown artist, CC BY, https://source.test/. Arranged for violin with Counterpart.',
  );
});

test('makes one PDF at a time, and says when it fails', async () => {
  let fail!: (error: Error) => void;
  vi.mocked(scorePdf).mockReturnValue(
    new Promise((_, reject) => {
      fail = reject;
    }),
  );
  const { user } = renderInApp(<ScoreExports />, { open: sampleOpen() });
  await user.click(pdf());
  expect(pdf()).toBeDisabled();
  fail(new Error('no memory'));
  expect(await screen.findByRole('alert')).toHaveTextContent('The PDF couldn’t be made');
  expect(pdf()).toBeEnabled();
  expect(download).not.toHaveBeenCalled();
});
