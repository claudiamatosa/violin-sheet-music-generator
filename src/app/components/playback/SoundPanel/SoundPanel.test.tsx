import { fireEvent, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { Accompaniment, PracticeSettings } from '@/core/project/types';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { SoundPanel } from './SoundPanel';

const show = (accompaniment: Accompaniment, settings: Partial<PracticeSettings> = {}) =>
  renderInApp(<SoundPanel />, {
    open: sampleOpen({ settings: { difficulty: 'Beginner', accompaniment, position: 0, ...settings } }),
  });
const sliders = () =>
  screen.getAllByRole('slider').map((s) => `${s.getAttribute('aria-label')}: ${s.getAttribute('aria-valuetext')}`);

const VIOLIN = ['Violin volume: 100%', 'Violin tone: Natural'];
test.each([
  ['none', VIOLIN],
  ['original', [...VIOLIN, 'Original mix volume: 70%']],
  ['backing', [...VIOLIN, 'Cleaned backing volume: 70%']],
  ['backing-metronome', [...VIOLIN, 'Cleaned backing volume: 70%', 'Metronome volume: 80%']],
  ['metronome', [...VIOLIN, 'Metronome volume: 80%']],
] as const)('shows only the sounds that are heard with "%s"', (accompaniment, expected) => {
  show(accompaniment);
  expect(sliders()).toEqual(expected);
});

test('changes one volume and keeps the others', async () => {
  const { user, store } = show('metronome', { volumes: { violin: 55 } });
  await user.click(screen.getByRole('button', { name: 'Violin quieter' }));
  expect(store.changeSettings).toHaveBeenLastCalledWith({ volumes: { violin: 50 } });
  await user.click(screen.getByRole('button', { name: 'Metronome louder' }));
  expect(store.changeSettings).toHaveBeenLastCalledWith({ volumes: { violin: 55, metronome: 85 } });
});

test('gives the original and the backing the same volume', () => {
  const { store, unmount } = show('original', { volumes: { recording: 20 } });
  expect(sliders()).toContain('Original mix volume: 20%');
  fireEvent.change(screen.getByRole('slider', { name: 'Original mix volume' }), { target: { value: '0' } });
  expect(store.changeSettings).toHaveBeenLastCalledWith({ volumes: { recording: 0 } });
  unmount();
  show('backing', { volumes: { recording: 20 } });
  expect(sliders()).toContain('Cleaned backing volume: 20%');
});

test('makes the violin warmer or brighter, and says by how much', async () => {
  const { user, store, unmount } = show('none');
  await user.click(screen.getByRole('button', { name: 'Violin warmer' }));
  expect(store.changeSettings).toHaveBeenLastCalledWith({ tone: -1 });
  await user.click(screen.getByRole('button', { name: 'Violin brighter' }));
  expect(store.changeSettings).toHaveBeenLastCalledWith({ tone: 1 });
  unmount();
  const warm = show('none', { tone: -5 });
  expect(sliders()).toContain('Violin tone: Warmer 5');
  expect(screen.getByRole('button', { name: 'Violin warmer' })).toBeDisabled();
  warm.unmount();
  show('none', { tone: 2 });
  expect(sliders()).toContain('Violin tone: Brighter 2');
});
