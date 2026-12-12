import { fireEvent, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { AudioPlayer } from './AudioPlayer';

const playback = {
  playing: false,
  position: 50,
  duration: 200,
  speed: 1,
  toggle: vi.fn(),
  seek: vi.fn(),
  playFrom: vi.fn(),
};

test('shows how far the track has played', () => {
  const { container } = renderInApp(
    <AudioPlayer title="Backing stem" samples={new Float32Array(100)} playback={playback} />,
  );
  expect(screen.getByRole('region', { name: 'Backing stem' })).toHaveTextContent('0:50 / 3:20');
  expect(container.querySelectorAll('rect.played').length / container.querySelectorAll('rect').length).toBeCloseTo(
    0.25,
  );
});

test('plays, pauses and moves to another place', async () => {
  const { user, unmount } = renderInApp(
    <AudioPlayer title="Backing stem" samples={new Float32Array(100)} playback={playback} />,
  );
  await user.click(screen.getByRole('button', { name: 'Play' }));
  expect(playback.toggle).toHaveBeenCalledOnce();
  fireEvent.change(screen.getByRole('slider', { name: 'Track position' }), { target: { value: '120' } });
  expect(playback.seek).toHaveBeenCalledExactlyOnceWith(120);
  unmount();
  renderInApp(
    <AudioPlayer title="Backing stem" samples={new Float32Array(100)} playback={{ ...playback, playing: true }} />,
  );
  expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
});
