import type { Meta, StoryObj } from '@storybook/react-vite';
import { InfoNote } from './InfoNote';

const meta = {
  title: 'Design system/Feedback/InfoNote',
  component: InfoNote,
  args: { title: '3 songs use 215 MB', children: 'Clearing your browsing data deletes them.' },
  parameters: { width: 308 },
} satisfies Meta<typeof InfoNote>;
export default meta;

export const Default: StoryObj<typeof meta> = {};
