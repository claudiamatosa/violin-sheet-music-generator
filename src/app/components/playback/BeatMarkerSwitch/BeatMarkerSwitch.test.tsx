import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { BeatMarkerSwitch } from './BeatMarkerSwitch';

const settings = { difficulty: 'Beginner', accompaniment: 'none', position: 0 } as const;

test('is on until it is switched off', async () => {
  const { user, store, unmount } = renderInApp(<BeatMarkerSwitch />, { open: sampleOpen({ settings }) });
  expect(screen.getByRole('switch', { name: 'Beat marker' })).toBeChecked();
  await user.click(screen.getByRole('switch'));
  expect(store.changeSettings).toHaveBeenCalledExactlyOnceWith({ beatMarker: false });
  unmount();
  renderInApp(<BeatMarkerSwitch />, { open: sampleOpen({ settings: { ...settings, beatMarker: false } }) });
  expect(screen.getByRole('switch', { name: 'Beat marker' })).not.toBeChecked();
});
