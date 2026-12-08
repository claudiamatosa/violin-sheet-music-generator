import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { WithEditor } from '@/stories/WithEditor';
import { EditorMessage } from './EditorMessage';

export default { title: 'Pages/Edit/Messages/EditorMessage', parameters: { ...IN_SONG, width: 690 } } satisfies Meta;

export const AddingANote: StoryObj = {
  render: () => (
    <InSong>
      <WithEditor begin={(editor) => editor.startAdding('note')}>
        {(editor) => <EditorMessage editor={editor} />}
      </WithEditor>
    </InSong>
  ),
};
export const OfferingTheBacking: StoryObj = {
  render: () => (
    <InSong>
      <WithEditor selected={0} begin={(editor) => editor.toggleMark('hold')}>
        {(editor) => <EditorMessage editor={editor} />}
      </WithEditor>
    </InSong>
  ),
};
