import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { WithEditor } from '@/stories/WithEditor';
import { RepeatPalette } from './RepeatPalette';

export default { title: 'Pages/Edit/Panels/RepeatPalette', parameters: { ...IN_SONG, width: 240 } } satisfies Meta;

export const Default: StoryObj = {
  render: () => (
    <InSong>
      <WithEditor selected={0}>
        {(editor) => editor.item && <RepeatPalette editor={editor} item={editor.item} />}
      </WithEditor>
    </InSong>
  ),
};
