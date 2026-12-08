import type { Meta, StoryObj } from '@storybook/react-vite';
import { FileButton } from './FileButton';

export default { title: 'Design system/Actions/FileButton' } satisfies Meta;

export const Default: StoryObj = {
  render: () => (
    <FileButton accept=".mp3" onFile={() => {}}>
      Choose a file
    </FileButton>
  ),
};
export const Large: StoryObj = {
  render: () => (
    <FileButton appearance="primary" size="large" icon="upload" accept=".mp3" onFile={() => {}}>
      Choose a file
    </FileButton>
  ),
};
