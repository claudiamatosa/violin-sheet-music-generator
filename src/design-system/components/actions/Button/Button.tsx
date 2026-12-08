import type { ComponentProps } from 'react';
import { Icon } from '@/design-system/components/icons/Icon/Icon';
import { type ButtonLook, buttonClass } from './buttonLook';
import './Button.css';

type ButtonProps = ButtonLook & ComponentProps<'button'>;

export function Button({ appearance, size, icon, children, ...rest }: ButtonProps) {
  return (
    <button type="button" className={buttonClass({ appearance, size })} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}
