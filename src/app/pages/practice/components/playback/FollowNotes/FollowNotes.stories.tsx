import type { Meta, StoryObj } from '@storybook/react-vite';
import { FollowNotes } from './FollowNotes';

export default { title: 'Pages/Practice/Playback/FollowNotes', parameters: { width: 274 } } satisfies Meta;

export const On: StoryObj = { render: () => <FollowNotes on onChange={() => {}} /> };
export const Off: StoryObj = { render: () => <FollowNotes on={false} onChange={() => {}} /> };
