import type { Meta, StoryObj } from '@storybook/react-vite';
import { TextField } from './TextField';

const meta = {
  title: 'Design system/Forms/TextField',
  component: TextField,
  args: { label: 'Song name', defaultValue: 'Northbound' },
  parameters: { width: 320 },
} satisfies Meta<typeof TextField>;
export default meta;

export const Default: StoryObj<typeof meta> = {};
