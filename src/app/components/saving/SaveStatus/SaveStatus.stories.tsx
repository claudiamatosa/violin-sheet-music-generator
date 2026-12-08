import type { Meta, StoryObj } from '@storybook/react-vite';
import { SaveStatus } from './SaveStatus';

const meta = { title: 'App/Saving/SaveStatus', component: SaveStatus, args: { status: 'saved' } } satisfies Meta<
  typeof SaveStatus
>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Saved: Story = {};
export const Saving: Story = { args: { status: 'saving' } };
export const Problem: Story = { args: { status: 'no-space' } };
