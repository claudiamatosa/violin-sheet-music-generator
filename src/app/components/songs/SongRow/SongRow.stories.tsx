import type { Meta, StoryObj } from '@storybook/react-vite';
import { ProjectContext, type ProjectStore } from '@/core/project/projectStore';
import { SongRow } from './SongRow';

const store = { renameSong: async () => {}, deleteSong: async () => {} } as unknown as ProjectStore;
const meta = {
  title: 'App/Songs/SongRow',
  component: SongRow,
  args: {
    song: { id: 'a', title: 'Northbound', duration: 198, changes: 2, changedAt: Date.now(), bytes: 70_000_000 },
  },
  decorators: [
    (Story) => (
      <ProjectContext value={store}>
        <ul>
          <Story />
        </ul>
      </ProjectContext>
    ),
  ],
} satisfies Meta<typeof SongRow>;
export default meta;

export const Default: StoryObj<typeof meta> = {};
