import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { ButtonLink } from './ButtonLink';

test('is a link that goes to another page', async () => {
  const { user, path } = renderInApp(<ButtonLink to="/practice">Practice</ButtonLink>);
  await user.click(screen.getByRole('link', { name: 'Practice' }));
  expect(path()).toBe('/practice');
});
