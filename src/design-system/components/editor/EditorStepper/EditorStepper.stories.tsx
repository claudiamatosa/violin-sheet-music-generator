import type { Meta, StoryObj } from '@storybook/react-vite';
import { EditorStepper } from './EditorStepper';

const meta = {
  title: 'Design system/Editor/EditorStepper',
  component: EditorStepper,
  args: {
    label: 'Pitch',
    value: 'B4',
    less: { icon: 'down', label: 'Lower', onClick: () => {} },
    more: { icon: 'up', label: 'Higher', onClick: () => {} },
  },
  parameters: { width: 240 },
} satisfies Meta<typeof EditorStepper>;
export default meta;

export const Default: StoryObj<typeof meta> = {};
