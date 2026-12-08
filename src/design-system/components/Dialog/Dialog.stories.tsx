import type { Meta, StoryObj } from '@storybook/react-vite';
import { Dialog } from './Dialog';

const meta = {
  component: Dialog,
  args: {
    title: 'Delete Northbound?',
    children: 'This deletes the song, its scores and your changes from this browser. You can’t undo this.',
    confirm: 'Delete song',
    cancel: 'Keep song',
    onConfirm: () => {},
    onCancel: () => {},
  },
} satisfies Meta<typeof Dialog>;
export default meta;

export const Default: StoryObj<typeof meta> = {};
