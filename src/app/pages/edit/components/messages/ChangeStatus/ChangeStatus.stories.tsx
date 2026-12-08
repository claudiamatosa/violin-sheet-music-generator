import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { ChangeStatus } from './ChangeStatus';

export default { title: 'Pages/Edit/Messages/ChangeStatus', parameters: { ...IN_SONG } } satisfies Meta;

export const Default: StoryObj = {
  render: () => (
    <InSong>
      <div className="actions">
        <ChangeStatus />
      </div>
    </InSong>
  ),
};
