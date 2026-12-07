import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';

export default { title: 'Design system/Badge' } satisfies Meta;

export const Neutral: StoryObj = { render: () => <Badge>1 PART</Badge> };
export const Positive: StoryObj = { render: () => <Badge tone="positive">CC BY-SA</Badge> };
