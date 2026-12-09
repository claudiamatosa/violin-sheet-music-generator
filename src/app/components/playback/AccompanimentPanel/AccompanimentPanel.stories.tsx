import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { sheetProject } from '@/test/projects';
import { AccompanimentPanel } from './AccompanimentPanel';

export default { title: 'App/Playback/AccompanimentPanel', parameters: { ...IN_SONG, width: 274 } } satisfies Meta;

export const Default: StoryObj = {
  render: () => (
    <InSong>
      <AccompanimentPanel />
    </InSong>
  ),
};

/** A song read from sheet music. */
export const SheetMusic: StoryObj = {
  render: () => (
    <InSong song={sheetProject()}>
      <AccompanimentPanel />
    </InSong>
  ),
};

/** A song read from sheet music with no piano part. */
export const NoPianoPart: StoryObj = {
  render: () => (
    <InSong song={sheetProject({ piano: false })}>
      <AccompanimentPanel />
    </InSong>
  ),
};
