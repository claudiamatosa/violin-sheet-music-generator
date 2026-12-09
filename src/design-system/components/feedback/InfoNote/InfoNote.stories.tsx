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

export const WithItems: StoryObj<typeof meta> = {
  args: {
    title: 'Sources',
    children: 'Made with these tools:',
    newTab: 'opens in a new tab',
    items: [
      { text: 'First tool, MIT licence', href: 'https://example.com/first' },
      { text: 'Second tool, with no link' },
    ],
  },
};
