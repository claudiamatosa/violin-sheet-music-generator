import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { ScorePanel } from './ScorePanel';

export default { title: 'Pages/Review/Score/ScorePanel', parameters: { ...IN_SONG, width: 656 } } satisfies Meta;

export const Default: StoryObj = {
  render: () => (
    <InSong>
      <ScorePanel />
    </InSong>
  ),
};
