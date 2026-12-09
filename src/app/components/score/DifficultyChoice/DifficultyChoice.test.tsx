import { screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { sampleOpen, sheetProject } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { DifficultyChoice } from './DifficultyChoice';

test('changes the difficulty of the open song', async () => {
  const onChange = vi.fn();
  const { user, store } = renderInApp(<DifficultyChoice onChange={onChange} />, { open: sampleOpen() });
  expect(screen.getByRole('radio', { name: 'Beginner' })).toBeChecked();
  await user.click(screen.getByRole('radio', { name: 'Expert' }));
  expect(store.changeSettings).toHaveBeenCalledExactlyOnceWith({ difficulty: 'Expert' });
  expect(onChange).toHaveBeenCalledOnce();
});

test('offers no difficulty for a song from sheet music', () => {
  renderInApp(<DifficultyChoice />, { open: sampleOpen({}, sheetProject()) });
  expect(screen.queryByRole('radio')).not.toBeInTheDocument();
});
