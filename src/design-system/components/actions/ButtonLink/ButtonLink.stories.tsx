import type { Meta, StoryObj } from '@storybook/react-vite';
import { ButtonLink } from './ButtonLink';

export default { title: 'Design system/Actions/ButtonLink' } satisfies Meta;

export const Primary: StoryObj = {
  render: () => (
    <ButtonLink appearance="primary" to="/">
      Go to page
    </ButtonLink>
  ),
};
export const Secondary: StoryObj = { render: () => <ButtonLink to="/">Go to page</ButtonLink> };
