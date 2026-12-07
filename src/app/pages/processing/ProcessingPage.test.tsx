import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { Job } from '@/core/project/projectStore';
import { fromFile } from '@/core/project/sources';
import { renderInApp } from '@/test/renderInApp';
import { ProcessingPage } from './ProcessingPage';

const job: Job = {
  source: fromFile(new File([], 'hunter.mp3')),
  progress: { step: 'tools', fraction: 0 },
  log: [],
  seconds: 189,
};

test('names the song and its length', () => {
  renderInApp(<ProcessingPage />, { path: '/processing', job });
  expect(screen.getByRole('heading', { level: 1, name: 'hunter' })).toBeInTheDocument();
  expect(screen.getByText('hunter.mp3 · 3:09')).toBeInTheDocument();
});

test('leaves the length out until it is known', () => {
  renderInApp(<ProcessingPage />, { path: '/processing', job: { ...job, seconds: undefined } });
  expect(screen.getByText('hunter.mp3')).toBeInTheDocument();
});

test('goes back to import when cancelled', async () => {
  const { user, path } = renderInApp(<ProcessingPage />, { path: '/processing', job });
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(path()).toBe('/');
});
