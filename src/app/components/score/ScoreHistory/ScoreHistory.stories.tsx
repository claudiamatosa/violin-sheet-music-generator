import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { sampleOpen } from '@/test/projects';
import { ScoreHistory } from './ScoreHistory';

export default { title: 'App/Score/ScoreHistory', parameters: { ...IN_SONG, width: 480 } } satisfies Meta;

const { notes } = sampleOpen().score;

export const AsGenerated: StoryObj = {
  render: () => (
    <InSong>
      <ScoreHistory />
    </InSong>
  ),
};
export const Changed: StoryObj = {
  render: () => (
    <InSong
      song={{ edits: { Beginner: { past: [null], present: { notes: notes.slice(1), changes: 1 }, future: [] } } }}
    >
      <ScoreHistory />
    </InSong>
  ),
};
