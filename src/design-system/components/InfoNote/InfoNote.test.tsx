import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { InfoNote } from './InfoNote';

test('fits its title into the page outline', () => {
  const { rerender } = render(<InfoNote title="Good to know">Details</InfoNote>);
  expect(screen.getByRole('heading', { level: 2, name: 'Good to know' })).toBeInTheDocument();
  rerender(
    <InfoNote title="Good to know" heading="h3">
      Details
    </InfoNote>,
  );
  expect(screen.getByRole('heading', { level: 3 }).parentElement).toHaveTextContent('Details');
});
