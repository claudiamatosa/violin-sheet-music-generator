import type { Meta, StoryObj } from '@storybook/react-vite';
import { Icon, type IconName } from './Icon';

export default { title: 'Design system/Icon' } satisfies Meta;

const NAMES: IconName[] = [
  'arrow',
  'chevron',
  'current',
  'done',
  'download',
  'error',
  'file',
  'note',
  'pause',
  'play',
  'signal',
  'upload',
  'volume',
  'waiting',
  'wave',
];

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
