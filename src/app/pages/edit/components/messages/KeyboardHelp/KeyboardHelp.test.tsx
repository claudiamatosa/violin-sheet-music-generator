import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { KeyboardHelp } from './KeyboardHelp';

test('explains every key', () => {
  renderInApp(<KeyboardHelp />);
  expect(screen.getAllByRole('term').map((keys) => keys.textContent)).toEqual(['← →', '↑ ↓', 'Alt ← →', 'Delete']);
  expect(screen.getByText('Turn it into a rest')).toBeInTheDocument();
});
