import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { NewScoreLink } from './NewScoreLink';

test('leads to making another score', async () => {
  const { user, path } = renderInApp(<NewScoreLink />, { path: '/songs' });
  await user.click(screen.getByRole('link', { name: 'New score' }));
  expect(path()).toBe('/');
});
