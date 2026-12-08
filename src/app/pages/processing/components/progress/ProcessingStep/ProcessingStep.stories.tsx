import type { Meta, StoryObj } from '@storybook/react-vite';
import { ProcessingStep } from './ProcessingStep';

export default { title: 'Pages/Processing/Progress/ProcessingStep' } satisfies Meta;

export const EveryState: StoryObj = {
  render: () => (
    <ol>
      <ProcessingStep step="tools" state="done" fraction={1} seconds={198} />
      <ProcessingStep step="separate" state="current" fraction={0.5} seconds={198} />
      <ProcessingStep step="notes" state="waiting" fraction={0} seconds={198} />
    </ol>
  ),
};
