import { fireEvent, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { SpeedPanel } from './SpeedPanel';

const at = (speed?: number) =>
  sampleOpen({ settings: { difficulty: 'Beginner', accompaniment: 'none', position: 0, speed } });
const slider = () => screen.getByRole('slider', { name: 'Speed' });

test('starts at the speed of the song, with the tempo names within reach', () => {
  renderInApp(<SpeedPanel />, { open: at() });
  expect(slider()).toHaveAttribute('aria-valuetext', 'Allegro, 120 beats a minute');
  expect(slider()).toHaveAttribute('min', '60');
  expect(slider()).toHaveAttribute('max', '180');
  expect(screen.getAllByRole('radio').map((r) => r.closest('label')?.textContent)).toEqual([
    'Original · 120',
    'Adagio · 70',
    'Andante · 88',
    'Moderato · 112',
    'Allegro · 132',
    'Presto · 180',
  ]);
  expect(screen.getByRole('radio', { name: /Original/ })).toBeChecked();
});

test('changes to a tempo name, and back to exactly the speed of the song', async () => {
  const { user, store, unmount } = renderInApp(<SpeedPanel />, { open: at() });
  await user.click(screen.getByRole('radio', { name: /Adagio/ }));
  expect(store.changeSettings).toHaveBeenLastCalledWith({ speed: 70 / 120 });
  unmount();
  const slow = renderInApp(<SpeedPanel />, { open: at(70 / 120) });
  expect(screen.getByRole('radio', { name: /Adagio/ })).toBeChecked();
  await slow.user.click(screen.getByRole('radio', { name: /Original/ }));
  expect(slow.store.changeSettings).toHaveBeenLastCalledWith({ speed: 1 });
});

test('changes one beat a minute at a time, with buttons and the slider', async () => {
  const { user, store } = renderInApp(<SpeedPanel />, { open: at() });
  await user.click(screen.getByRole('button', { name: 'Slower' }));
  expect(store.changeSettings).toHaveBeenLastCalledWith({ speed: 119 / 120 });
  await user.click(screen.getByRole('button', { name: 'Faster' }));
  expect(store.changeSettings).toHaveBeenLastCalledWith({ speed: 121 / 120 });
  fireEvent.change(slider(), { target: { value: '93' } });
  expect(store.changeSettings).toHaveBeenLastCalledWith({ speed: 93 / 120 });
});

test('stops at the slowest', () => {
  renderInApp(<SpeedPanel />, { open: at(0.5) });
  expect(screen.getByRole('button', { name: 'Slower' })).toBeDisabled();
  expect(screen.queryByRole('radio', { checked: true })).not.toBeInTheDocument();
});
