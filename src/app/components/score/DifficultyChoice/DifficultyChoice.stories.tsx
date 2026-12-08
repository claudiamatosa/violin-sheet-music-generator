import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { DifficultyChoice } from './DifficultyChoice';

export default { title: 'App/Score/DifficultyChoice', parameters: { ...IN_SONG, width: 320 } } satisfies Meta;

export const Default: StoryObj = {
  render: () => (
    <InSong>
      <DifficultyChoice />
    </InSong>
  ),
};
