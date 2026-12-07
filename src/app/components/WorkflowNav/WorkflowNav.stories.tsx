import type { Meta, StoryObj } from '@storybook/react-vite';
import '../AppShell/AppShell.css';
import { WorkflowNav } from './WorkflowNav';

export default { title: 'App/WorkflowNav', parameters: { width: 224 } } satisfies Meta;

export const BeforeImport: StoryObj = {
  render: () => (
    <div className="sidebar">
      <WorkflowNav hasScore={false} />
    </div>
  ),
};
export const Practising: StoryObj = {
  render: () => (
    <div className="sidebar">
      <WorkflowNav hasScore />
    </div>
  ),
  parameters: { path: '/practice' },
};
