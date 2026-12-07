import type { Meta, StoryObj } from '@storybook/react-vite';
import { SUGGESTED_SONGS } from '@/core/songs/suggestions';
import { SongRow } from './SongRow';

export default { title: 'Import/SongRow' } satisfies Meta;

export const Default: StoryObj = {
  render: () => (
    <ul>
      <SongRow song={SUGGESTED_SONGS[0]} onImport={() => {}} />
    </ul>
  ),
};
