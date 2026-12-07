import type { Meta, StoryObj } from '@storybook/react-vite';
import { SongFinder } from './SongFinder';

export default { title: 'Import/SongFinder' } satisfies Meta;

export const Suggestions: StoryObj = { render: () => <SongFinder onImport={() => {}} /> };
