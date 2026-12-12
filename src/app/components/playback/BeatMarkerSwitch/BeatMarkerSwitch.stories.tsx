import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { BeatMarkerSwitch } from './BeatMarkerSwitch';

export default { title: 'App/Playback/BeatMarkerSwitch', parameters: { ...IN_SONG, width: 274 } } satisfies Meta;

export const Default: StoryObj = {
  render: () => (
    <InSong>
      <BeatMarkerSwitch />
    </InSong>
  ),
};
