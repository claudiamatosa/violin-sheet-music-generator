import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { PracticeFilePanel } from './PracticeFilePanel';

test('saves at the current place, under a name it shows first', async () => {
  const { user, store } = renderInApp(<PracticeFilePanel position={12.5} />, { open: sampleOpen() });
  expect(screen.getByText('winter-song.counterpart')).toBeInTheDocument();
  expect(screen.queryByText('Opened from file')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Save practice file' }));
  expect(store.save).toHaveBeenCalledExactlyOnceWith(12.5);
});

test('says when the practice came from a file', () => {
  renderInApp(<PracticeFilePanel position={0} />, { open: sampleOpen({}, true) });
  expect(screen.getByText('Opened from file')).toBeInTheDocument();
});
