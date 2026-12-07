import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { AccompanimentPanel } from './AccompanimentPanel';

test('chooses what plays alongside the violin', async () => {
  const { user, store } = renderInApp(<AccompanimentPanel />, { open: sampleOpen() });
  expect(screen.getByRole('radio', { name: 'Backing + metronome' })).toBeChecked();
  await user.click(screen.getByRole('radio', { name: 'No backing' }));
  expect(store.changeSettings).toHaveBeenCalledExactlyOnceWith({ accompaniment: 'none' });
});
