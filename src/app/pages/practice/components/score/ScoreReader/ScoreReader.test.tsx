import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { sampleOpen, sheetProject } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { ScoreReader } from './ScoreReader';

test('shows the whole score in an area the keyboard can scroll', () => {
  renderInApp(<ScoreReader />, { open: sampleOpen() });
  const reader = screen.getByRole('region', { name: 'Full score' });
  expect(reader).toHaveTextContent('Beginner');
  expect(reader).toHaveTextContent('8 measures · 0:16');
  expect(screen.getByRole('region', { name: 'Score, scrollable' })).toHaveAttribute('tabindex', '0');
  // Changes are undone and reset in Edit.
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Full violin score for Winter Song' })).toBeInTheDocument();
});

test('shows no difficulty for a song from sheet music', () => {
  renderInApp(<ScoreReader />, { open: sampleOpen({}, sheetProject()) });
  expect(screen.getByRole('region', { name: 'Full score' })).not.toHaveTextContent('Beginner');
});
