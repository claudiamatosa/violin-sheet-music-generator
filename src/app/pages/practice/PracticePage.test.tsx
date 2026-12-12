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

test('plays at the saved volumes, with the saved tone for the violin alone', async () => {
  const sound = { volumes: { violin: 50, recording: 20, metronome: 10 }, tone: 5 };
  const { user } = renderInApp(<PracticePage />, {
    open: sampleOpen({ settings: { ...settings('backing-metronome'), ...sound } }),
    path: '/practice',
  });
  await user.click(screen.getByRole('button', { name: 'Play' }));
  // The tracks start in this order: violin, metronome, backing.
  await waitFor(() => expect(audio.gains.map((g) => g.level)).toEqual([0.5, 0.1, 0.2]));
  expect(audio.filters).toEqual([{ strength: 6 }]);
  expect(screen.getByRole('slider', { name: 'Violin volume' })).toHaveValue('50');
});

test('starts at the saved place and says where that is in the score', () => {
  renderInApp(<PracticePage />, { open: sampleOpen({ settings: settings('none', 5) }), path: '/practice' });
  expect(measure()).toBe('Measure 3 of 8 · Beat 3');
  fireEvent.change(screen.getByRole('slider', { name: 'Position' }), { target: { value: '0' } });
  expect(measure()).toBe('Measure 1 of 8 · Beat 1');
  fireEvent.change(screen.getByRole('slider', { name: 'Position' }), { target: { value: '16' } });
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
  fireEvent.change(screen.getByRole('slider', { name: 'Position' }), { target: { value: '7' } });
  expect(store.changeSettings).toHaveBeenCalledExactlyOnceWith({ position: 7 });
});

test('can stop following the notes, and starts a new score', async () => {
  const { user, path } = renderInApp(<PracticePage />, { open: sampleOpen(), path: '/practice' });
  await user.click(screen.getByRole('switch', { name: 'Follow notes' }));
  expect(screen.getByRole('switch', { name: 'Follow notes' })).not.toBeChecked();
  await user.click(screen.getByRole('link', { name: /New score/ }));
  expect(path()).toBe('/');
});

test('copies no recording before one is heard', () => {
  const { read, open } = countingOpen();
  renderInApp(<PracticePage />, { open, path: '/songs/winter/practice' });
  expect(read).toEqual([]);
});

test('plays at the chosen speed, and shows the time that takes', async () => {
  const open = sampleOpen({ settings: { ...settings('none', 5), speed: 0.5 } });
  const { user } = renderInApp(<PracticePage />, { open, path: '/practice' });
  expect(measure()).toBe('Measure 3 of 8 · Beat 3');
  expect(screen.getByTestId('playback-time')).toHaveTextContent('0:10 / 0:32');
  await user.click(screen.getByRole('button', { name: 'Play' }));
  await waitFor(() => expect(audio.sounding[0]?.offset).toBe(10));
});

test('repeats a section that starts where the music is', async () => {
  const { user } = renderInApp(<PracticePage />, {
    open: sampleOpen({ settings: settings('none', 5) }),
    path: '/practice',
  });
  await user.click(screen.getByRole('radio', { name: 'Section' }));
  expect(screen.getByText('Measure 3')).toBeInTheDocument();
  expect(screen.getByText('Measure 6')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'End one measure earlier' }));
  await user.click(screen.getByRole('button', { name: 'Play' }));
  expect(await screen.findByText('Repeating measures 3–5')).toBeInTheDocument();
  const [from, to] = audio.sounding[0].loop!;
  expect(from).toBeCloseTo(4);
  expect(to).toBeCloseTo(10, 2);
});

test('repeats the whole piece', async () => {
  const { user } = renderInApp(<PracticePage />, {
    open: sampleOpen({ settings: settings('none') }),
    path: '/practice',
  });
  await user.click(screen.getByRole('radio', { name: 'Whole piece' }));
  await user.click(screen.getByRole('button', { name: 'Play' }));
  expect(await screen.findByText('Repeating full score')).toBeInTheDocument();
  expect(audio.sounding[0].loop).toEqual([0, 16]);
});

test('moves to a note chosen with the keyboard, and says where it is', async () => {
  const { user } = renderInApp(<PracticePage />, {
    open: sampleOpen({ settings: settings('none') }),
    path: '/practice',
  });
  screen.getByRole('region', { name: /^Score, scrollable/ }).focus();
  await user.keyboard('{ArrowRight}{ArrowRight}');
  expect(measure()).toBe('Measure 1 of 8 · Beat 3');
  expect(screen.getAllByText('Measure 1 of 8 · Beat 3')).toHaveLength(2);
  await user.keyboard('{ArrowLeft}');
  expect(measure()).toBe('Measure 1 of 8 · Beat 2');
  await user.click(screen.getByRole('button', { name: 'Play' }));
  await waitFor(() => expect(audio.sounding[0]?.offset).toBeCloseTo(0.5, 2));
});
