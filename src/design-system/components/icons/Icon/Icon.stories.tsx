import type { Meta, StoryObj } from '@storybook/react-vite';
import { Icon, type IconName } from './Icon';

export default { title: 'Design system/Icons/Icon', parameters: { width: 900 } } satisfies Meta;

const NAMES = Object.keys(import.meta.glob('./svg/*.svg')).map((path) => path.slice(6, -4) as IconName);

export const All: StoryObj = {
  render: () => (
    <ul className="actions">
      {NAMES.map((name) => (
        <li key={name} className="caption">
          <Icon name={name} /> {name}
        </li>
      ))}
    </ul>
  ),
};
