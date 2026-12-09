import { screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { fakeAudio } from '@/test/fakeAudio';
import { sampleOpen, sheetProject } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { BackingPanel } from './BackingPanel';

afterEach(() => vi.unstubAllGlobals());

test('switches between the original and the backing without stopping', async () => {
  const audio = fakeAudio();
  const { user } = renderInApp(<BackingPanel />, { open: sampleOpen() });
  await user.click(screen.getByRole('button', { name: 'Play' }));
  await waitFor(() => expect(audio.sounding).toHaveLength(1));
  await user.click(screen.getByRole('radio', { name: 'Original mix' }));
  const [backing, original] = audio.gains;
  expect([original.level, backing.level]).toEqual([1, 0]);
  expect(audio.sources).toHaveLength(2);
  expect(screen.getByRole('region', { name: 'Original mix' })).toBeInTheDocument();
});

test('plays the piano part of sheet music, with nothing to compare it with', () => {
  renderInApp(<BackingPanel />, { open: sampleOpen({}, sheetProject()) });
  expect(screen.queryByRole('radio', { name: 'Original mix' })).not.toBeInTheDocument();
  expect(screen.getByText('The piano part from the sheet music, played as a backing track.')).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Piano backing' })).toBeInTheDocument();
});

test('offers the metronome when sheet music has no piano part', () => {
  renderInApp(<BackingPanel />, { open: sampleOpen({}, sheetProject({ piano: false })) });
  expect(screen.getByRole('heading', { name: 'Metronome' })).toBeInTheDocument();
  expect(
    screen.getByText(
      'This sheet music has no piano part, so there is no backing track. Practise with the metronome instead.',
    ),
  ).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Play' })).not.toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: /WAV$/ }).map((b) => b.textContent?.trim())).toEqual(['Metronome only']);
});
