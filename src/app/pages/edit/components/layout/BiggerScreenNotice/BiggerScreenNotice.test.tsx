import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { BiggerScreenNotice } from './BiggerScreenNotice';

test('offers what a phone can still do', async () => {
  const { user, store, path } = renderInApp(<BiggerScreenNotice />, { open: sampleOpen() });
  expect(screen.getByRole('heading', { name: 'Editing needs a bigger screen' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Save file' }));
  expect(store.saveFile).toHaveBeenCalledOnce();
  await user.click(screen.getByRole('link', { name: 'Practice score' }));
  expect(path()).toBe('/songs/winter/practice');
});
