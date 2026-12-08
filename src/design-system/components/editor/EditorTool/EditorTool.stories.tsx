import type { Meta, StoryObj } from '@storybook/react-vite';
import { EditorTool } from './EditorTool';

const meta = {
  title: 'Design system/Editor/EditorTool',
  component: EditorTool,
  args: { icon: 'quarter', label: 'Quarter note', onClick: () => {} },
} satisfies Meta<typeof EditorTool>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = { args: { selected: true } };
export const Disabled: Story = { args: { disabled: true } };
export const Text: Story = { args: { icon: undefined, text: 'Fine', label: 'The end, after jumping back' } };
export const Outlined: Story = { args: { icon: 'up', label: 'Higher', outlined: true } };
