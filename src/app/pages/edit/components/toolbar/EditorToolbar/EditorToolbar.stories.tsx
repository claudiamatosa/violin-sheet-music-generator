import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { WithEditor } from '@/stories/WithEditor';
import { withTriplet } from '@/test/projects';
import { EditorToolbar } from './EditorToolbar';

export default { title: 'Pages/Edit/Toolbar/EditorToolbar', parameters: { ...IN_SONG, width: 690 } } satisfies Meta;

export const NothingSelected: StoryObj = {
  render: () => (
    <InSong>
      <WithEditor>{(editor) => <EditorToolbar editor={editor} />}</WithEditor>
    </InSong>
  ),
};
export const NoteSelected: StoryObj = {
  render: () => (
    <InSong>
      <WithEditor selected={0}>{(editor) => <EditorToolbar editor={editor} />}</WithEditor>
    </InSong>
  ),
};
export const AddingARest: StoryObj = {
  render: () => (
    <InSong>
      <WithEditor begin={(editor) => editor.startAdding('rest')}>
        {(editor) => <EditorToolbar editor={editor} />}
      </WithEditor>
    </InSong>
  ),
};
export const TupletNote: StoryObj = {
  render: () => (
    <InSong song={{ sheet: withTriplet().score }}>
      <WithEditor selected={6080}>{(editor) => <EditorToolbar editor={editor} />}</WithEditor>
    </InSong>
  ),
};
