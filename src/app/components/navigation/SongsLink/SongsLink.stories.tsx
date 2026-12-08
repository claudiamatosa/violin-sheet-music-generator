import type { Meta, StoryObj } from '@storybook/react-vite';
import '@/app/components/layout/AppShell/AppShell.css';
import { SongsLink } from './SongsLink';

const meta = {
  title: 'App/Navigation/SongsLink',
  parameters: { width: 224 },
  render: () => (
    <div className="sidebar">
      <SongsLink />
    </div>
  ),
} satisfies Meta;
export default meta;

export const Elsewhere: StoryObj = {};
export const Current: StoryObj = { parameters: { path: '/songs' } };
