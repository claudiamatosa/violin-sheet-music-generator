import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { ScoreExports } from './ScoreExports';

export default { title: 'Pages/Review/Score/ScoreExports', parameters: { ...IN_SONG } } satisfies Meta;

export const Default: StoryObj = {
  render: () => (
    <InSong>
      <ScoreExports />
    </InSong>
  ),
};
