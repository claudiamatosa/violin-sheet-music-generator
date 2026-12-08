import type { Meta, StoryObj } from '@storybook/react-vite';
import { CrashPage } from './CrashPage';

export default { title: 'App/Layout/CrashPage' } satisfies Meta;

export const Default: StoryObj = { render: () => <CrashPage /> };
