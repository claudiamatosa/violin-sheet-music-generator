import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { WithEditor } from '@/stories/WithEditor';
import { NotePanel } from './NotePanel';

export default { title: 'Pages/Edit/Panels/NotePanel', parameters: { ...IN_SONG, width: 274 } } satisfies Meta;

export const NothingSelected: StoryObj = {
  render: () => (
    <InSong>
      <WithEditor>{(editor) => <NotePanel editor={editor} onPlayFrom={() => {}} />}</WithEditor>
    </InSong>
  ),
};
export const NoteSelected: StoryObj = {
  render: () => (
    <InSong>
      <WithEditor selected={8}>{(editor) => <NotePanel editor={editor} onPlayFrom={() => {}} />}</WithEditor>
    </InSong>
  ),
};
