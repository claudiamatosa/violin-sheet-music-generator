import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { FinderMessage } from './FinderMessage';

test('only interrupts for problems', () => {
  const { rerender } = render(<FinderMessage title="Searching" text="Wait" />);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  rerender(
    <FinderMessage error title="No connection" text="Check it" action={<button type="button">Try again</button>} />,
  );
  expect(screen.getByRole('alert')).toContainElement(screen.getByRole('button', { name: 'Try again' }));
});
