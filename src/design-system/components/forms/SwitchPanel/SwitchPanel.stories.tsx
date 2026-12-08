import type { Meta, StoryObj } from '@storybook/react-vite';
import { SwitchPanel } from './SwitchPanel';

const meta = {
  title: 'Design system/Forms/SwitchPanel',
  component: SwitchPanel,
  args: {
    title: 'Hear the original',
    hint: 'Plays the recording with the violin.',
    on: false,
    state: 'OFF',
    onChange: () => {},
  },
  parameters: { width: 274 },
} satisfies Meta<typeof SwitchPanel>;
export default meta;

export const Off: StoryObj<typeof meta> = {};
export const On: StoryObj<typeof meta> = { args: { on: true, state: 'ON' } };
