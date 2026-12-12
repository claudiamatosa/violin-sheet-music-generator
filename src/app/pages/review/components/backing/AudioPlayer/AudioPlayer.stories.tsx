import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { AudioPlayer } from './AudioPlayer';

export default { title: 'Pages/Review/Backing/AudioPlayer', parameters: { width: 308 } } satisfies Meta;

const samples = Float32Array.from({ length: 44100 }, (_, i) => Math.sin(i / 9) * Math.abs(Math.sin(i / 3000)));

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
  return <AudioPlayer title="Backing stem" samples={samples} playback={playback} />;
}

export const Default: StoryObj = { render: () => <Demo /> };
