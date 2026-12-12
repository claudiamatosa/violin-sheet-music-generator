import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { NewSongLink } from './NewSongLink';

test('leads to adding a song', async () => {
  const { user, path } = renderInApp(<NewSongLink />, { path: '/songs' });
  await user.click(screen.getByRole('link', { name: 'New song' }));
  expect(path()).toBe('/');
});
