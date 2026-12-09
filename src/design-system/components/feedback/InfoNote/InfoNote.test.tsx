import { render, screen, within } from '@testing-library/react';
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

test('lists lines after the text, with links that open in a new tab', () => {
  render(
    <InfoNote
      title="Sources"
      newTab="opens in a new tab"
      items={[{ text: 'First tool', href: 'https://example.com/first' }, { text: 'Second tool' }]}
    >
      Made with these tools:
    </InfoNote>,
  );
  const items = screen.getAllByRole('listitem');
  expect(items.map((item) => item.textContent)).toEqual(['First tool (opens in a new tab)', 'Second tool']);
  const link = screen.getByRole('link', { name: 'First tool (opens in a new tab)' });
  expect(link).toHaveAttribute('href', 'https://example.com/first');
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  expect(within(items[1]).queryByRole('link')).toBeNull();
});

test('leaves out the list when there are no lines', () => {
  render(
    <InfoNote title="Good to know" items={[]}>
      Details
    </InfoNote>,
  );
  expect(screen.queryByRole('list')).toBeNull();
});
