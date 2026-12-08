import type { Meta, StoryObj } from '@storybook/react-vite';
import { DeleteSongDialog } from './DeleteSongDialog';

export default { title: 'App/Songs/DeleteSongDialog' } satisfies Meta;

export const Default: StoryObj = {
  render: () => <DeleteSongDialog title="Northbound" onDelete={() => {}} onCancel={() => {}} />,
};
