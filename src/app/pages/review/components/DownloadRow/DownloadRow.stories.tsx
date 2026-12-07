import type { Meta, StoryObj } from '@storybook/react-vite';
import { DownloadRow } from './DownloadRow';

export default { title: 'Review/DownloadRow' } satisfies Meta;

export const Primary: StoryObj = {
  render: () => <DownloadRow primary label="Cleaned backing" format="WAV" onClick={() => {}} />,
};
export const Secondary: StoryObj = {
  render: () => <DownloadRow label="Metronome only" format="WAV" onClick={() => {}} />,
};
