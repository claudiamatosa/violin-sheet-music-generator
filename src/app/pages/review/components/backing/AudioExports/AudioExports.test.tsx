import { screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { download } from '@/shared/download';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { AudioExports } from './AudioExports';

vi.mock('@/shared/download', () => ({ download: vi.fn() }));

test.each([
  ['Cleaned backing WAV', 'winter-song-backing.wav'],
  ['Backing + metronome WAV', 'winter-song-backing-metronome.wav'],
  ['Metronome only WAV', 'winter-song-metronome.wav'],
])('%s saves %s', async (name, file) => {
  const { user } = renderInApp(<AudioExports />, { open: sampleOpen() });
  await user.click(screen.getByRole('button', { name }));
  expect(download).toHaveBeenLastCalledWith(file, expect.objectContaining({ type: 'audio/wav' }));
});
