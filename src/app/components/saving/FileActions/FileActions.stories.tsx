import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { FileActions } from './FileActions';

export default { title: 'App/Saving/FileActions', parameters: { ...IN_SONG } } satisfies Meta;

export const Default: StoryObj = {
  render: () => (
    <InSong>
      <FileActions song />
    </InSong>
  ),
};
export const Narrow: StoryObj = {
  render: () => (
    <InSong>
      <FileActions song narrow />
    </InSong>
  ),
};
export const WithoutASong: StoryObj = {
  render: () => (
    <InSong>
      <FileActions />
    </InSong>
  ),
};
