import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { AudioExports } from './AudioExports';

export default { title: 'Pages/Review/Backing/AudioExports', parameters: { ...IN_SONG, width: 288 } } satisfies Meta;

export const Default: StoryObj = {
  render: () => (
    <InSong>
      <AudioExports />
    </InSong>
  ),
};
