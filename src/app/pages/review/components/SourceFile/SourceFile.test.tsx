import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { sampleCredit, sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { SourceFile } from './SourceFile';

test('credits a song from the finder', () => {
  const { container } = renderInApp(<SourceFile />, { open: sampleOpen({ credit: sampleCredit }) });
  expect(container).toHaveTextContent('Vitne · CC BY · Source');
  expect(screen.getByRole('link', { name: 'CC BY' })).toHaveAttribute('href', sampleCredit.licenceUrl);
  expect(screen.getByRole('link', { name: 'Source' })).toHaveAttribute('href', sampleCredit.sourceUrl);
});

test('shows only the file and its length for a song of your own', () => {
  const { container } = renderInApp(<SourceFile />, { open: sampleOpen() });
  expect(container).toHaveTextContent('Winter Song.mp3Source file · 0:16');
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});
