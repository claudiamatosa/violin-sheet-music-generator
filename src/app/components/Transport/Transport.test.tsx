import { fireEvent, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { Transport } from './Transport';

const playback = { playing: false, position: 4, duration: 198, toggle: vi.fn(), seek: vi.fn(), playFrom: vi.fn() };

test('plays and moves through the score', async () => {
  const { user } = renderInApp(<Transport playback={playback} place="Measure 2 of 79" />);
  const transport = screen.getByRole('region', { name: 'Playback' });
  expect(transport).toHaveTextContent('Ready to playMeasure 2 of 790:04 / 3:18');
  await user.click(screen.getByRole('button', { name: 'Play' }));
  expect(playback.toggle).toHaveBeenCalledOnce();
  const slider = screen.getByRole('slider', { name: 'Position' });
  expect(slider).toHaveAttribute('aria-valuetext', '0:04');
  fireEvent.change(slider, { target: { value: '60' } });
  expect(playback.seek).toHaveBeenCalledExactlyOnceWith(60);
});

test('says when it is playing, even before the length is known', () => {
  renderInApp(<Transport playback={{ ...playback, playing: true, position: 0, duration: 0 }} place="" />);
  expect(screen.getByText('Playing full score')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
});
