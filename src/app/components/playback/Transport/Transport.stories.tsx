import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Transport } from './Transport';

export default { title: 'App/Playback/Transport', parameters: { width: 1000 } } satisfies Meta;

function Demo() {
  const [playing, setPlaying] = useState(false);
  const [position, seek] = useState(46);
  const playback = {
    playing,
    position,
    duration: 198,
    speed: 1,
    toggle: () => setPlaying(!playing),
    playFrom: () => {},
    seek,
  };
  return <Transport playback={playback} place="Measure 19 of 79 · Beat 3" doing="Ready to play" />;
}

export const Default: StoryObj = { render: () => <Demo /> };
