import type { Meta, StoryObj } from '@storybook/react-vite';
import { ProjectContext, type ProjectStore } from '@/core/project/projectStore';
import '@/app/components/layout/AppShell/AppShell.css';
import { WorkflowNav } from './WorkflowNav';

const meta = {
  title: 'App/Navigation/WorkflowNav',
  parameters: { width: 224 },
  render: (_, { parameters }) => (
    <ProjectContext value={{ open: parameters.song && { project: { id: parameters.song } } } as ProjectStore}>
      <div className="sidebar">
        <WorkflowNav />
      </div>
    </ProjectContext>
  ),
} satisfies Meta;
export default meta;

export const BeforeThereIsASong: StoryObj = {};
export const Editing: StoryObj = { parameters: { song: 'a', path: '/songs/a/edit' } };
