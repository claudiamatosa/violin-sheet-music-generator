import type { Meta, StoryObj } from '@storybook/react-vite';
import { SectionMarks } from './SectionMarks';

export default { title: 'App/Playback/SectionMarks', parameters: { width: 320 } } satisfies Meta;

const measures = [0, 1, 2].map((i) => ({
  start: i * 3840,
  end: (i + 1) * 3840,
  left: i * 100,
  right: (i + 1) * 100,
  inner: i * 100,
  top: 40,
  gap: 10,
}));

export const TwoMeasures: StoryObj = {
  render: () => (
    <div style={{ position: 'relative', height: 90 }}>
      <SectionMarks from={3840} to={3 * 3840} measures={measures} />
    </div>
  ),
};
