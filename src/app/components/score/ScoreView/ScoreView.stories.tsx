import type { Meta, StoryObj } from '@storybook/react-vite';
import { ScorePaper } from '@/app/components/score/ScorePaper/ScorePaper';
import { toMusicXml } from '@/core/score/musicxml';
import { ScoreView } from './ScoreView';

export default { title: 'App/Score/ScoreView' } satisfies Meta;

const musicXml = toMusicXml(
  {
    notes: [67, 69, 71, 72, 74, 72, 71, 69].map((midi, i) => ({ start: i * 960, length: 960, midi })),
    key: { tonic: 7, minor: false, fifths: 1, scale: [] },
    meters: [{ measure: 0, beats: 4, beatType: 4 }],
    bpm: 96,
    measures: 2,
  },
  'Example',
  'Violin',
);

export const FollowingANote: StoryObj = {
  render: () => (
    <ScorePaper title="Example" part="Violin solo" details={['Example', 'mm. 1–2']}>
      <ScoreView musicXml={musicXml} label="Example score" position={9 * 240} />
    </ScorePaper>
  ),
};
