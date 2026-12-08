import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { AccompanimentPanel } from './AccompanimentPanel';

export default { title: 'App/Playback/AccompanimentPanel', parameters: { ...IN_SONG, width: 274 } } satisfies Meta;

export const Default: StoryObj = {
  render: () => (
    <InSong>
      <AccompanimentPanel />
    </InSong>
  ),
};
