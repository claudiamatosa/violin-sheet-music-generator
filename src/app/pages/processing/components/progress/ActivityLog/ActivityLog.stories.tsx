import type { Meta, StoryObj } from '@storybook/react-vite';
import '@/app/pages/processing/components/progress/ProcessingPanel/ProcessingPanel.css';
import { ActivityLog } from './ActivityLog';

export default { title: 'Pages/Processing/Progress/ActivityLog' } satisfies Meta;

export const Default: StoryObj = {
  render: () => (
    <ActivityLog
      entries={[
        { id: 'log.opened', values: { name: 'northbound.mp3', time: '3:18' } },
        { id: 'log.tools' },
        { id: 'log.notes', values: { found: 230, tidied: 12 } },
      ]}
    />
  ),
};
