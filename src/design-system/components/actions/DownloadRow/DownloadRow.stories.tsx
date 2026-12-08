import type { Meta, StoryObj } from '@storybook/react-vite';
import { DownloadRow } from './DownloadRow';

export default { title: 'Design system/Actions/DownloadRow' } satisfies Meta;

export const Primary: StoryObj = {
  render: () => <DownloadRow primary label="Cleaned backing" name="Cleaned backing WAV" onClick={() => {}} />,
};
export const Secondary: StoryObj = {
  render: () => <DownloadRow label="Metronome only" name="Metronome only WAV" onClick={() => {}} />,
};
