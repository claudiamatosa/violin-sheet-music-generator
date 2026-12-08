import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';

export default { title: 'Design system/Feedback/Badge' } satisfies Meta;

export const Neutral: StoryObj = { render: () => <Badge>1 PART</Badge> };
export const Positive: StoryObj = { render: () => <Badge tone="positive">Ready to export</Badge> };
