import { screen, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { scorePdf } from '@/app/pages/review/scorePdf';
import { download } from '@/shared/download';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { ScoreExports } from './ScoreExports';

vi.mock('@/shared/download', () => ({ download: vi.fn() }));
vi.mock('@/app/pages/review/scorePdf', () => ({ scorePdf: vi.fn() }));
const pdf = () => screen.getByRole('button', { name: 'Download PDF' });
beforeEach(() => void vi.clearAllMocks());

test('keeps both downloads in a section of their own', () => {
  renderInApp(<ScoreExports />, { open: sampleOpen() });
  const section = screen.getByRole('region', { name: 'Download the score' });
  expect(
    within(section)
      .getAllByRole('button')
      .map((b) => b.textContent?.trim()),
  ).toEqual(['Download MusicXML', 'Download PDF']);
});

test('names files after the song and difficulty', async () => {
  const settings = { difficulty: 'Expert', accompaniment: 'none', position: 0 } as const;
  const { user } = renderInApp(<ScoreExports />, { open: sampleOpen({ settings }) });
  await user.click(screen.getByRole('button', { name: 'Download MusicXML' }));
  expect(download).toHaveBeenLastCalledWith('winter-song-expert.musicxml', expect.any(Blob));
  const made = new Blob();
  vi.mocked(scorePdf).mockResolvedValue(made);
  await user.click(pdf());
  expect(download).toHaveBeenLastCalledWith('winter-song-expert.pdf', made);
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
