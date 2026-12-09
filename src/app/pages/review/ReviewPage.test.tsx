import { screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { countingOpen, sampleOpen, sheetProject } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { ReviewPage } from './ReviewPage';

test('shows both outputs', () => {
  renderInApp(<ReviewPage />, { open: sampleOpen(), path: '/review' });
  expect(screen.getByRole('heading', { level: 1, name: 'Winter Song' })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Violin sheet music' })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Cleaned backing track' })).toBeInTheDocument();
});

test('leads to a new song, to editing and to practice', async () => {
  const { user, path } = renderInApp(<ReviewPage />, { open: sampleOpen(), path: '/songs/winter/review' });
  const score = screen.getByRole('region', { name: 'Violin sheet music' });
  await user.click(within(score).getByRole('link', { name: 'Edit score' }));
  expect(path()).toBe('/songs/winter/edit');
  await user.click(within(screen.getByRole('main')).getByRole('link', { name: /Practice score/ }));
  expect(path()).toBe('/songs/winter/practice');
  await user.click(screen.getByRole('link', { name: /New song/ }));
  expect(path()).toBe('/');
});

test('renames the song in place of its title', async () => {
  const { user, store } = renderInApp(<ReviewPage />, { open: sampleOpen(), path: '/songs/winter/review' });
  const rename = () => screen.getByRole('button', { name: 'Rename Winter Song' });
  await user.click(rename());
  await user.keyboard('{Escape}');
  expect(rename()).toHaveFocus();
  await user.click(rename());
  await user.keyboard('{Enter}');
  expect(store.renameSong).not.toHaveBeenCalled();
  await user.click(rename());
  await user.keyboard('Spring Song{Enter}');
  expect(store.renameSong).toHaveBeenCalledExactlyOnceWith('winter', 'Spring Song');
});

test('asks to check a song from sheet music against the page', () => {
  renderInApp(<ReviewPage />, { open: sampleOpen({}, sheetProject()), path: '/review' });
  expect(screen.getByText('Check the violin part against the page, then practise or export it.')).toBeInTheDocument();
});

test('reads only the backing it shows, and copies no recording to check what there is', () => {
  const { read, open } = countingOpen();
  renderInApp(<ReviewPage />, { open, path: '/review' });
  expect(new Set(read)).toEqual(new Set(['backing']));
});
