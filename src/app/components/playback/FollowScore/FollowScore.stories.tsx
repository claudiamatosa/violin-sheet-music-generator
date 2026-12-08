import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { sampleOpen } from '@/test/projects';
import { FollowScore } from './FollowScore';

export default { title: 'App/Playback/FollowScore', parameters: { ...IN_SONG, width: 274 } } satisfies Meta;

const { notes } = sampleOpen().score;

/** Only shown once the score has repeats, jumps or pauses that the recording does not. */
export const WithARepeat: StoryObj = {
  render: () => (
    <InSong
      song={{
        edits: { Beginner: { past: [null], present: { notes, signs: { 0: ['repeat-end'] }, changes: 1 }, future: [] } },
      }}
    >
      <FollowScore />
    </InSong>
  ),
};
