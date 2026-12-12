import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { SpeedPanel } from './SpeedPanel';

export default { title: 'App/Playback/SpeedPanel', parameters: { ...IN_SONG, width: 274 } } satisfies Meta;

export const Original: StoryObj = {
  render: () => (
    <InSong>
      <SpeedPanel />
    </InSong>
  ),
};

export const Slower: StoryObj = {
  render: () => (
    <InSong song={{ settings: { difficulty: 'Beginner', accompaniment: 'backing', position: 0, speed: 70 / 120 } }}>
      <SpeedPanel />
    </InSong>
  ),
};
