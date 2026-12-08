import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { Job } from '@/core/project/projectStore';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { WorkflowNav } from './WorkflowNav';

const step = (name: string) => screen.getByRole('link', { name });

test('keeps review closed until there is a score', () => {
  renderInApp(<WorkflowNav />);
  expect(step('Import audio')).toHaveAttribute('aria-current', 'step');
  expect(step('Review & export')).toHaveAttribute('aria-disabled', 'true');
  expect(step('Review & export')).not.toHaveAttribute('href');
  expect(screen.getAllByRole('link')).toHaveLength(2);
});

test('counts processing as part of import, even with an earlier song open', () => {
  renderInApp(<WorkflowNav />, { path: '/processing', open: sampleOpen(), job: {} as Job });
  expect(step('Import audio')).toHaveAttribute('aria-current', 'step');
  expect(step('Review & export')).toHaveAttribute('aria-disabled', 'true');
});

test('moves between the pages of the open song', async () => {
  const { user, path } = renderInApp(<WorkflowNav />, { path: '/songs/winter/practice', open: sampleOpen() });
  expect(step('Practice score')).toHaveAttribute('aria-current', 'step');
  expect(step('Import audio')).toHaveTextContent('✓');
  await user.click(step('Edit score'));
  expect(path()).toBe('/songs/winter/edit');
  await user.click(step('Review & export'));
  expect(path()).toBe('/songs/winter/review');
});

test('marks no step as current on the songs page', () => {
  renderInApp(<WorkflowNav />, { path: '/songs' });
  expect(screen.getAllByRole('link').filter((l) => l.hasAttribute('aria-current'))).toEqual([]);
});
