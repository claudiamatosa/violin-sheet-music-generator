import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { sheetProject } from '@/test/projects';
import { BackingPanel } from './BackingPanel';

export default { title: 'Pages/Review/Backing/BackingPanel', parameters: { ...IN_SONG, width: 308 } } satisfies Meta;

export const Default: StoryObj = {
  render: () => (
    <InSong>
      <BackingPanel />
    </InSong>
  ),
};

/** A song read from sheet music. */
export const SheetMusic: StoryObj = {
  render: () => (
    <InSong song={sheetProject()}>
      <BackingPanel />
    </InSong>
  ),
};

/** A song read from sheet music with no piano part. */
export const NoPianoPart: StoryObj = {
  render: () => (
    <InSong song={sheetProject({ piano: false })}>
      <BackingPanel />
    </InSong>
  ),
};
