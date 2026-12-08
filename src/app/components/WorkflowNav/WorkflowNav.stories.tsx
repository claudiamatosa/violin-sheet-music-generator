import type { Meta, StoryObj } from '@storybook/react-vite';
import { ProjectContext, type ProjectStore } from '@/core/project/projectStore';
import '../AppShell/AppShell.css';
import { WorkflowNav } from './WorkflowNav';

const meta = {
  title: 'App/WorkflowNav',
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

export const BeforeImport: StoryObj = {};
export const Editing: StoryObj = { parameters: { song: 'a', path: '/songs/a/edit' } };
