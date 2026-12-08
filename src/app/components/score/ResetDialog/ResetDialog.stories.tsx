import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { ResetDialog } from './ResetDialog';

export default { title: 'App/Score/ResetDialog', parameters: { ...IN_SONG } } satisfies Meta;

export const Default: StoryObj = {
  render: () => (
    <InSong>
      <ResetDialog onClose={() => {}} />
    </InSong>
  ),
};
