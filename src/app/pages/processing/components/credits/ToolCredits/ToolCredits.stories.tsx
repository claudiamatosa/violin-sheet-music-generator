import type { Meta, StoryObj } from '@storybook/react-vite';
import { ToolCredits } from './ToolCredits';

export default {
  title: 'Pages/Processing/Credits/ToolCredits',
  component: ToolCredits,
  parameters: { width: 308 },
} satisfies Meta<typeof ToolCredits>;

export const Audio: StoryObj<typeof ToolCredits> = { args: { source: 'audio' } };
export const SheetMusic: StoryObj<typeof ToolCredits> = { args: { source: 'sheet-music' } };
