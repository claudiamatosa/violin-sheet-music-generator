import type { Meta, StoryObj } from '@storybook/react-vite';
import { IN_SONG, InSong } from '@/stories/InSong';
import { WithEditor } from '@/stories/WithEditor';
import { SymbolPalette } from './SymbolPalette';

export default { title: 'Pages/Edit/Panels/SymbolPalette', parameters: { ...IN_SONG, width: 240 } } satisfies Meta;

export const ForANote: StoryObj = {
  render: () => (
    <InSong>
      <WithEditor selected={0}>{(editor) => <SymbolPalette editor={editor} />}</WithEditor>
    </InSong>
  ),
};
