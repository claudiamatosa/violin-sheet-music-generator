import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { WorkflowNav } from './WorkflowNav';

const step = (name: string) => screen.getByRole('link', { name });

test('keeps review closed until there is a score', () => {
  renderInApp(<WorkflowNav hasScore={false} />);
  expect(step('Import audio')).toHaveAttribute('aria-current', 'step');
  expect(step('Review & export')).toHaveAttribute('aria-disabled', 'true');
  expect(step('Review & export')).not.toHaveAttribute('href');
  expect(screen.queryByRole('link', { name: 'Practice score' })).not.toBeInTheDocument();
});

test('counts processing as part of import', () => {
  renderInApp(<WorkflowNav hasScore={false} />, { path: '/processing' });
  expect(step('Import audio')).toHaveAttribute('aria-current', 'step');
});

test('shows practice while practising, and goes back to review', async () => {
  const { user, path } = renderInApp(<WorkflowNav hasScore />, { path: '/practice' });
  expect(step('Practice score')).toHaveAttribute('aria-current', 'step');
  expect(step('Import audio')).toHaveTextContent('✓');
  await user.click(step('Review & export'));
  expect(path()).toBe('/review');
});
