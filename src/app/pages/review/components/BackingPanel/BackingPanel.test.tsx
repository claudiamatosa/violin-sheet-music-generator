import { screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { fakeAudio } from '@/test/fakeAudio';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { BackingPanel } from './BackingPanel';

afterEach(() => vi.unstubAllGlobals());

test('switches between the original and the backing without stopping', async () => {
  const audio = fakeAudio();
  const { user } = renderInApp(<BackingPanel />, { open: sampleOpen() });
  await user.click(screen.getByRole('button', { name: 'Play' }));
  await waitFor(() => expect(audio.sounding).toHaveLength(2));
  const [original, backing] = audio.gains;
  expect([original.level, backing.level]).toEqual([0, 1]);
  await user.click(screen.getByRole('radio', { name: 'Original mix' }));
  expect([original.level, backing.level]).toEqual([1, 0]);
  expect(audio.sources).toHaveLength(2);
  expect(screen.getByRole('region', { name: 'Original mix' })).toBeInTheDocument();
});
