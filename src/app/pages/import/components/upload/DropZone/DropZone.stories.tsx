import type { Meta, StoryObj } from '@storybook/react-vite';
import { DropZone } from './DropZone';

export default { title: 'Pages/Import/Upload/DropZone' } satisfies Meta;

export const Default: StoryObj = { render: () => <DropZone onFile={() => {}} /> };
export const DragOver: StoryObj = { render: () => <DropZone onFile={() => {}} initialState="drag-over" /> };
export const WrongFile: StoryObj = { render: () => <DropZone onFile={() => {}} initialState="wrong-file" /> };
