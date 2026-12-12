import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import type { Repeat } from '@/app/hooks/useScorePlayback';
import { IN_SONG, InSong } from '@/stories/InSong';
import { RepeatPanel } from './RepeatPanel';

export default { title: 'App/Playback/RepeatPanel', parameters: { ...IN_SONG, width: 274 } } satisfies Meta;

function Working({ start }: { start: Repeat['kind'] }) {
  const [kind, choose] = useState(start);
  const [section, changeSection] = useState({ first: 2, last: 5 });
  return <RepeatPanel repeat={{ kind, section, choose, changeSection }} />;
}

export const Off: StoryObj = {
  render: () => (
    <InSong>
      <Working start="off" />
    </InSong>
  ),
};
export const WithSection: StoryObj = {
  render: () => (
    <InSong>
      <Working start="section" />
    </InSong>
  ),
};
