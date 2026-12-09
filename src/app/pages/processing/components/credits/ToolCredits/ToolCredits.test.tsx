import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { ToolCredits } from './ToolCredits';

const links = () => screen.getAllByRole('link').map((link) => link.getAttribute('href'));

test('says the music stays on the device, and credits the audio tools', () => {
  renderInApp(<ToolCredits source="audio" />);
  expect(screen.getByRole('heading', { level: 3, name: 'Private and open source' })).toBeInTheDocument();
  expect(screen.getByText(/processed on this device and never uploaded/)).toBeInTheDocument();
  expect(links()).toEqual([
    'https://github.com/facebookresearch/demucs',
    'https://github.com/spotify/basic-pitch-ts',
    'https://github.com/CPJKU/beat_this',
  ]);
});

test('shows homr’s notice, linking to homr before the web port', () => {
  renderInApp(<ToolCredits source="sheet-music" />);
  expect(links()).toEqual(['https://github.com/liebharc/homr', 'https://github.com/claudiamatosa/homr-web']);
  expect(
    screen.getByRole('link', {
      name: 'Uses homr (https://github.com/liebharc/homr), licensed under AGPL-3.0 (opens in a new tab)',
    }),
  ).toBeInTheDocument();
  expect(screen.getByText(/homr model weights by the homr contributors.*CC BY-SA 4\.0/)).toBeInTheDocument();
});
