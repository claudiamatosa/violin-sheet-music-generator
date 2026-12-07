import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@/design-system/components/Button/Button';
import { FinderMessage } from './FinderMessage';

export default { title: 'Import/FinderMessage' } satisfies Meta;

export const Information: StoryObj = {
  render: () => <FinderMessage title="No songs found" text="Try one of these." />,
};
export const Problem: StoryObj = {
  render: () => (
    <FinderMessage
      error
      title="Couldn’t reach the song library"
      text="Check your connection."
      action={<Button appearance="primary">Try again</Button>}
    />
  ),
};
