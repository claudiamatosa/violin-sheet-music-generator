import { screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { ReviewPage } from './ReviewPage';

afterEach(() => vi.unstubAllGlobals());

test('shows both outputs', () => {
  renderInApp(<ReviewPage />, { open: sampleOpen(), path: '/review' });
  expect(screen.getByRole('heading', { level: 1, name: 'Winter Song' })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Violin sheet music' })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Cleaned backing track' })).toBeInTheDocument();
});

test.each([
  [false, 0],
  [true, 1],
])('asks before throwing the score away (answer: %s)', async (answer, times) => {
  vi.stubGlobal(
    'confirm',
    vi.fn(() => answer),
  );
  const { user, store } = renderInApp(<ReviewPage />, { open: sampleOpen(), path: '/review' });
  await user.click(screen.getByRole('button', { name: /New project/ }));
  expect(window.confirm).toHaveBeenCalledOnce();
  expect(store.discard).toHaveBeenCalledTimes(times);
});
