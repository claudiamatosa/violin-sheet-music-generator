import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { ToolGroup } from './ToolGroup';

test('names the tools it holds', () => {
  render(
    <ToolGroup label="Pauses" columns={3} half>
      <button type="button">Hold</button>
    </ToolGroup>,
  );
  expect(screen.getByRole('group', { name: 'Pauses' })).toContainElement(screen.getByRole('button', { name: 'Hold' }));
});
