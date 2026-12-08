import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { ScorePaper } from './ScorePaper';

test('heads the score with its song, part and details', () => {
  render(
    <ScorePaper title="Winter Song" part="Violin solo" details={['Preview', 'mm. 1–8']}>
      Notes
    </ScorePaper>,
  );
  expect(screen.getByRole('heading', { name: 'Winter Song' })).toHaveAttribute('translate', 'no');
  for (const text of ['Violin solo', 'Preview', 'mm. 1–8', 'Notes']) expect(screen.getByText(text)).toBeInTheDocument();
});
