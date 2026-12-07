import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { ProgressBar } from './ProgressBar';

test('shows and announces the same amount', () => {
  render(<ProgressBar label="Overall progress" percent={42} />);
  const bar = screen.getByRole('progressbar', { name: 'Overall progress' });
  expect(bar).toHaveAttribute('aria-valuenow', '42');
  expect(bar.firstChild).toHaveStyle({ width: '42%' });
});
