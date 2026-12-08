import { screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { SongList } from './SongList';

test('lists every song in order, under the right level of heading', () => {
  const song = { duration: 60, changes: 0, changedAt: Date.now(), bytes: 1e6 };
  const songs = ['Winter', 'Summer'].map((title) => ({ ...song, id: title, title }));
  renderInApp(<SongList songs={songs} label="Your songs" heading="h2" />);
  const rows = within(screen.getByRole('list', { name: 'Your songs' })).getAllByRole('listitem');
  expect(rows.map((row) => within(row).getByRole('heading', { level: 2 }).textContent)).toEqual(['Winter', 'Summer']);
});
