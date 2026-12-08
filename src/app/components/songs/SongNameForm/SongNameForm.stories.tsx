import type { Meta, StoryObj } from '@storybook/react-vite';
import { SongNameForm } from './SongNameForm';

export default { title: 'App/Songs/SongNameForm' } satisfies Meta;

export const Default: StoryObj = {
  render: () => <SongNameForm title="Northbound" onSave={() => {}} onCancel={() => {}} />,
};
export const Narrow: StoryObj = { ...Default, parameters: { width: 320 } };
