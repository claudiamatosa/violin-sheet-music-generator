import type { Meta, StoryObj } from '@storybook/react-vite';
import { PlayButton } from './PlayButton';

export default { title: 'Design system/PlayButton' } satisfies Meta;

const all = (surface: 'score' | 'backing' | 'song') => (
  <div className="actions">
    <PlayButton surface={surface} playing={false} aria-label="Play" />
    <PlayButton surface={surface} playing aria-label="Pause" />
    <PlayButton surface={surface} playing={false} disabled aria-label="Play" />
  </div>
);

export const Score: StoryObj = { render: () => all('score') };
export const Song: StoryObj = { render: () => all('song') };
export const Backing: StoryObj = { render: () => <div className="player">{all('backing')}</div> };
