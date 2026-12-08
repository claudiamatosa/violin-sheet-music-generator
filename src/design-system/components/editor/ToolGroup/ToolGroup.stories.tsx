import type { Meta, StoryObj } from '@storybook/react-vite';
import { EditorTool } from '@/design-system/components/editor/EditorTool/EditorTool';
import { ToolGroup } from './ToolGroup';

const tool = (icon: 'hold' | 'breath' | 'break' | 'staccato' | 'tenuto' | 'accent') => (
  <EditorTool key={icon} icon={icon} label={icon} onClick={() => {}} />
);
const meta = {
  title: 'Design system/Editor/ToolGroup',
  component: ToolGroup,
  args: { label: 'Pauses', columns: 3, children: (['hold', 'breath', 'break'] as const).map(tool) },
  parameters: { width: 240 },
  decorators: [
    (Story) => (
      <div className="tool-groups">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ToolGroup>;
export default meta;

export const Default: StoryObj<typeof meta> = {};
export const Half: StoryObj<typeof meta> = { args: { half: true } };
