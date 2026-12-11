import type { Meta, StoryObj } from '@storybook/react-vite';
import { ProcessingPanel } from './ProcessingPanel';

export default { title: 'Pages/Processing/Progress/ProcessingPanel' } satisfies Meta;

export const FirstVisit: StoryObj = {
  render: () => (
    <ProcessingPanel
      details="northbound.mp3"
      progress={{ step: 'tools', fraction: 0.4 }}
      log={[]}
      onCancel={() => {}}
    />
  ),
};
export const Slow: StoryObj = {
  render: () => (
    <ProcessingPanel
      details="northbound.mp3 · 3:18"
      seconds={198}
      progress={{ step: 'separate', fraction: 0.2 }}
      log={[{ id: 'log.opened', values: { name: 'northbound.mp3', time: '3:18' } }, { id: 'log.tools' }]}
      onCancel={() => {}}
      slow
    />
  ),
};
export const FindingNotes: StoryObj = {
  render: () => (
    <ProcessingPanel
      details="northbound.mp3 · 3:18"
      seconds={198}
      progress={{ step: 'notes', fraction: 0.64 }}
      log={[
        { id: 'log.opened', values: { name: 'northbound.mp3', time: '3:18' } },
        { id: 'log.tools' },
        { id: 'log.separated' },
      ]}
      onCancel={() => {}}
    />
  ),
};
