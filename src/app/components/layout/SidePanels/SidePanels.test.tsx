import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { SidePanels } from './SidePanels';

test('holds the panels beside a score', () => {
  render(<SidePanels>Accompaniment</SidePanels>);
  expect(screen.getByText('Accompaniment')).toHaveClass('side-panels');
});
