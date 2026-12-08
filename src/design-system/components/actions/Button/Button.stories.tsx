import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';

export default { title: 'Design system/Actions/Button' } satisfies Meta;

export const Primary: StoryObj = { render: () => <Button appearance="primary">Action</Button> };
export const Secondary: StoryObj = { render: () => <Button>Action</Button> };
export const WithIcon: StoryObj = {
  render: () => (
    <Button appearance="primary" icon="download">
      Action
    </Button>
  ),
};
export const Disabled: StoryObj = { render: () => <Button disabled>Action</Button> };
