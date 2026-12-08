import type { Meta, StoryObj } from '@storybook/react-vite';
import { BeatMarker } from './BeatMarker';

export default { title: 'App/Playback/BeatMarker', parameters: { width: 320 } } satisfies Meta;

const measure = { start: 0, end: 16, left: 0, right: 320, inner: 0, top: 20, gap: 10 };

export const SecondBeat: StoryObj = {
  render: () => (
    <div style={{ position: 'relative', height: 90 }}>
      <BeatMarker position={4} measures={[measure]} anchors={[]} />
    </div>
  ),
};
