import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { sampleOpen, sheetProject } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { AccompanimentPanel } from './AccompanimentPanel';

test('chooses what plays alongside the violin', async () => {
  const { user, store } = renderInApp(<AccompanimentPanel />, { open: sampleOpen() });
  expect(screen.getByRole('radio', { name: 'Backing + metronome' })).toBeChecked();
  await user.click(screen.getByRole('radio', { name: 'No backing' }));
  expect(store.changeSettings).toHaveBeenCalledExactlyOnceWith({ accompaniment: 'none' });
});

const choices = () =>
  screen.getAllByRole('radio').map((radio) => radio.getAttribute('aria-label') ?? radio.closest('label')?.textContent);

test('leaves out the original mix for sheet music, and the backing when there is no piano', () => {
  const { unmount } = renderInApp(<AccompanimentPanel />, { open: sampleOpen({}, sheetProject()) });
  expect(choices()).toEqual(['No backing', 'Cleaned backing', 'Backing + metronome', 'Metronome only']);
  unmount();
  renderInApp(<AccompanimentPanel />, { open: sampleOpen({}, sheetProject({ piano: false })) });
  expect(choices()).toEqual(['No backing', 'Metronome only']);
  expect(screen.getByRole('radio', { name: 'Metronome only' })).toBeChecked();
});
