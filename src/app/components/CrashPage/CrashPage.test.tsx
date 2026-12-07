import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { CrashPage } from './CrashPage';

test('says what was lost and starts again with a full reload', () => {
  renderInApp(<CrashPage />, { path: '/review' });
  expect(screen.getByRole('alert')).toHaveTextContent('Practice files you’ve saved are safe');
  expect(screen.getByRole('link', { name: 'Start again' })).toHaveAttribute('href', './');
});
