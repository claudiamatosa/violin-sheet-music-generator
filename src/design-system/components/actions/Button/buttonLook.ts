import type { IconName } from '@/design-system/components/icons/Icon/Icon';

export interface ButtonLook {
  appearance?: 'primary' | 'secondary';
  size?: 'default' | 'large';
  icon?: IconName;
}

/** Shared by everything that looks like a button. */
export const buttonClass = ({ appearance = 'secondary', size = 'default' }: ButtonLook) =>
  `button button--${appearance} button--${size}`;
