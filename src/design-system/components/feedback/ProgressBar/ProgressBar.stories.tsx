import type { Meta, StoryObj } from '@storybook/react-vite';
import { ProgressBar } from './ProgressBar';

export default { title: 'Design system/Feedback/ProgressBar' } satisfies Meta;

export const Halfway: StoryObj = { render: () => <ProgressBar label="Progress" percent={50} /> };
export const Finished: StoryObj = { render: () => <ProgressBar label="Progress" percent={100} /> };
