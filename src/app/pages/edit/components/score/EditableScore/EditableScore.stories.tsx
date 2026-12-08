import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { WithEditor } from '@/stories/WithEditor';
import { EditableScore } from './EditableScore';

export default { title: 'Pages/Edit/Score/EditableScore', parameters: { ...IN_SONG, width: 690 } } satisfies Meta;

export const NoteSelected: StoryObj = {
  render: () => (
    <InSong>
      <WithEditor selected={8}>{(editor) => <EditableScore editor={editor} zoom={1} />}</WithEditor>
    </InSong>
  ),
};
export const AddingANote: StoryObj = {
  render: () => (
    <InSong>
      <WithEditor begin={(editor) => editor.startAdding('note')}>
        {(editor) => <EditableScore editor={editor} zoom={1} />}
      </WithEditor>
    </InSong>
  ),
};
