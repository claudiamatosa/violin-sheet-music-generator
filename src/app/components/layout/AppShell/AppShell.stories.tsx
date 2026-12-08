import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { AppShell } from './AppShell';

export default { title: 'App/Layout/AppShell', parameters: { ...IN_SONG, width: 1280 } } satisfies Meta;

export const Default: StoryObj = {
  render: () => (
    <InSong>
      <AppShell
        withSong
        breadcrumb="Winter Song"
        songCrumb
        eyebrow="Where you are"
        title="Title of the page"
        intro="What the page is for."
      >
        Content
      </AppShell>
    </InSong>
  ),
};
