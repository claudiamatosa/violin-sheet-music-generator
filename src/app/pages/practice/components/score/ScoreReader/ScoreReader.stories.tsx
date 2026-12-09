import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { ScoreReader } from './ScoreReader';

export default { title: 'Pages/Practice/Score/ScoreReader', parameters: { ...IN_SONG, width: 690 } } satisfies Meta;

export const Default: StoryObj = {
  render: () => (
    <InSong>
      <ScoreReader position={960} playing />
    </InSong>
  ),
};
