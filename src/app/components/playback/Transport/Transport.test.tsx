import { fireEvent, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { Transport } from './Transport';

const playback = {
  playing: false,
  position: 4,
  duration: 198,
  speed: 1,
  toggle: vi.fn(),
  seek: vi.fn(),
  playFrom: vi.fn(),
};

test('plays and moves through the score', async () => {
  const { user } = renderInApp(<Transport playback={playback} place="Measure 2 of 79" doing="Ready to play" />);
  const transport = screen.getByRole('region', { name: 'Playback' });
  expect(transport).toHaveTextContent('Ready to playMeasure 2 of 790:04 / 3:18');
  await user.click(screen.getByRole('button', { name: 'Play' }));
  expect(playback.toggle).toHaveBeenCalledOnce();
  const slider = screen.getByRole('slider', { name: 'Position' });
  expect(slider).toHaveAttribute('aria-valuetext', '0:04');
  fireEvent.change(slider, { target: { value: '60' } });
  expect(playback.seek).toHaveBeenCalledExactlyOnceWith(60);
});

test('says what it is doing, even before the length is known', () => {
  const start = { ...playback, playing: true, position: 0, duration: 0 };
  renderInApp(<Transport playback={start} place="" doing="Repeating measures 3–6" />);
  expect(screen.getByText('Repeating measures 3–6')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
});

test('shows how long it takes at the chosen speed', () => {
  renderInApp(<Transport playback={{ ...playback, position: 60, speed: 0.5 }} place="" doing="" />);
  expect(screen.getByTestId('playback-time')).toHaveTextContent('2:00 / 6:36');
  expect(screen.getByRole('slider')).toHaveValue('60');
});
