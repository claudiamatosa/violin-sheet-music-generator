import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { SaveStatus } from './SaveStatus';

test.each([
  ['saved', 'Saved in this browser'],
  ['saving', 'Saving…'],
  ['no-space', 'Not saved'],
  ['blocked', 'Not saved'],
] as const)('says "%s" in words', (status, text) => {
  renderInApp(<SaveStatus status={status} />);
  expect(screen.getByText(text)).toBeInTheDocument();
});
