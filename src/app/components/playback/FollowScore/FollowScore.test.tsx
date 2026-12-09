import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { sampleOpen, sheetProject } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { FollowScore } from './FollowScore';

test('stays away while the score runs alongside the recording', () => {
  renderInApp(<FollowScore />, { open: sampleOpen() });
  expect(screen.queryByRole('switch')).not.toBeInTheDocument();
});

test('offers to rearrange the recording once it does not', async () => {
  const { user, store } = renderInApp(<FollowScore />, { open: { ...sampleOpen(), leavesRecording: true } });
  await user.click(screen.getByRole('switch', { name: 'Match backing to score', checked: false }));
  expect(store.changeSettings).toHaveBeenCalledExactlyOnceWith({ followScore: true });
});

test('stays away for sheet music, which always follows the score', () => {
  renderInApp(<FollowScore />, { open: { ...sampleOpen({}, sheetProject()), leavesRecording: true } });
  expect(screen.queryByRole('switch')).not.toBeInTheDocument();
});
