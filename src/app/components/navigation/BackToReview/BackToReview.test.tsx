import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { BackToReview } from './BackToReview';

test('goes back to the open song', async () => {
  const { user, path } = renderInApp(<BackToReview />, { open: sampleOpen(), path: '/songs/winter/practice' });
  await user.click(screen.getByRole('link', { name: 'Back to review' }));
  expect(path()).toBe('/songs/winter/review');
});
