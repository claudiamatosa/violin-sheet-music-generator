import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { SongsLink } from './SongsLink';

test('leads to the songs, and shows when they are open', async () => {
  const { user, path } = renderInApp(<SongsLink />, { path: '/songs/winter/edit' });
  const link = screen.getByRole('link', { name: 'Your songs' });
  expect(link).not.toHaveAttribute('aria-current');
  await user.click(link);
  expect(path()).toBe('/songs');
  expect(link).toHaveAttribute('aria-current', 'page');
});
