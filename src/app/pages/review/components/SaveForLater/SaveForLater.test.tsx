import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { SaveForLater } from './SaveForLater';

test('saves the practice, keeping its place', async () => {
  const { user, store } = renderInApp(<SaveForLater />);
  await user.click(screen.getByRole('button', { name: 'Save practice file' }));
  expect(store.save).toHaveBeenCalledExactlyOnceWith();
});
