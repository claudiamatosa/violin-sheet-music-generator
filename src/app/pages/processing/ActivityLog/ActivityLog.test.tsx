import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { ActivityLog } from './ActivityLog';

test('tells the story so far in plain words', () => {
  renderInApp(
    <ActivityLog
      entries={[
        { id: 'log.opened', values: { name: 'song.mp3', time: '3:09' } },
        { id: 'log.notes', values: { found: 230, tidied: 1 } },
      ]}
    />,
  );
  expect(screen.getByRole('log', { name: 'What’s happening' })).toBeInTheDocument();
  expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
    'Opened song.mp3, 3:09 long',
    'Found 230 notes, and tidied away 1 slide or stray sound',
  ]);
});
