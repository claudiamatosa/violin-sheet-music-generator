import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OutputPanel } from './OutputPanel';

test('is a region named by its title', () => {
  render(
    <>
      <OutputPanel icon="note" eyebrow="Output 01" title="Score" badge="1 PART">
        Notes
      </OutputPanel>
      <OutputPanel icon="wave" eyebrow="Output 02" title="Backing">
        Sound
      </OutputPanel>
    </>,
  );
  expect(screen.getByRole('region', { name: 'Score' })).toHaveTextContent('Output 01Score1 PARTNotes');
  expect(screen.getByRole('region', { name: 'Backing' })).toHaveTextContent('Sound');
});
