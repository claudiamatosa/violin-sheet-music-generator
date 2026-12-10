import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { evenGrid } from '@/core/project/sheetSong';
import type { Accompaniment } from '@/core/project/types';
import { fakeAudio } from '@/test/fakeAudio';
import { countingOpen, mixedMeters, sampleOpen, sheetProject } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { PracticePage } from './PracticePage';

const settings = (accompaniment: Accompaniment, position = 0) =>
  ({ difficulty: 'Beginner', accompaniment, position }) as const;
const measure = () => screen.getByTestId('measure').textContent;
let audio: ReturnType<typeof fakeAudio>;
beforeEach(() => {
  audio = fakeAudio();
});
afterEach(() => vi.unstubAllGlobals());

test.each([
  ['none', [1]],
  ['original', [1, 0.7]],
  ['backing', [1, 0.7]],
  ['backing-metronome', [1, 0.8, 0.7]],
  ['metronome', [1, 0.8]],
] as const)('plays the violin with "%s", loading nothing else', async (accompaniment, levels) => {
  const { user } = renderInApp(<PracticePage />, {
    open: sampleOpen({ settings: settings(accompaniment) }),
    path: '/practice',
  });
  await user.click(screen.getByRole('button', { name: 'Play' }));
  await waitFor(() => expect(audio.gains.map((g) => g.level)).toEqual(levels));
});

test('starts at the saved place and says where that is in the score', () => {
  renderInApp(<PracticePage />, { open: sampleOpen({ settings: settings('none', 5) }), path: '/practice' });
  expect(measure()).toBe('Measure 3 of 8 · Beat 3');
  fireEvent.change(screen.getByRole('slider'), { target: { value: '0' } });
  expect(measure()).toBe('Measure 1 of 8 · Beat 1');
  fireEvent.change(screen.getByRole('slider'), { target: { value: '16' } });
  expect(measure()).toContain('Measure 8 of 8');
});

test('counts bars and beats through changes of time signature', () => {
  const sheet = mixedMeters();
  const song = sheetProject({}, { sheet, grid: evenGrid(sheet), duration: 5.5, settings: settings('none', 5) });
  renderInApp(<PracticePage />, { open: sampleOpen({}, song), path: '/practice' });
  // 4/4, 4/4, then two bars of 3/8 at a quarter note a half second: 5 seconds is the second eighth of the last bar.
  expect(measure()).toBe('Measure 4 of 4 · Beat 2');
});

test('remembers the place that was reached', () => {
  const { store } = renderInApp(<PracticePage />, { open: sampleOpen(), path: '/practice' });
  expect(store.changeSettings).not.toHaveBeenCalled();
  fireEvent.change(screen.getByRole('slider'), { target: { value: '7' } });
  expect(store.changeSettings).toHaveBeenCalledExactlyOnceWith({ position: 7 });
});

test('can stop following the notes, and goes back to review', async () => {
  const { user, path } = renderInApp(<PracticePage />, { open: sampleOpen(), path: '/practice' });
  await user.click(screen.getByRole('switch', { name: 'Follow notes' }));
  expect(screen.getByRole('switch')).not.toBeChecked();
  await user.click(screen.getByRole('link', { name: /Back to review/ }));
  expect(path()).toBe('/songs/winter/review');
});

test('copies no recording before one is heard', () => {
  const { read, open } = countingOpen();
  renderInApp(<PracticePage />, { open, path: '/songs/winter/practice' });
  expect(read).toEqual([]);
});
