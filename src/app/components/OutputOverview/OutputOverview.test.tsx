import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { OutputOverview } from './OutputOverview';

test('explains both outputs', () => {
  renderInApp(<OutputOverview />);
  const overview = screen.getByRole('complementary', { name: 'Two separate outputs' });
  expect(overview).toHaveTextContent('Violin sheet music');
  expect(overview).toHaveTextContent('Cleaned backing track');
});
