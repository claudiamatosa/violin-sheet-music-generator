import type { Meta, StoryObj } from '@storybook/react-vite';
import { OutputOverview } from './OutputOverview';

export default { title: 'App/Layout/OutputOverview', parameters: { width: 308 } } satisfies Meta;

export const Default: StoryObj = { render: () => <OutputOverview /> };
