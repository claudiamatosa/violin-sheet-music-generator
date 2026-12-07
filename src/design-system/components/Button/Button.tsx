import type { ButtonHTMLAttributes } from 'react';
import { Icon } from '../Icon/Icon';
import { type ButtonLook, buttonClass } from './buttonLook';
import './Button.css';

type ButtonProps = ButtonLook & ButtonHTMLAttributes<HTMLButtonElement>;

export function Button({ appearance, size, icon, children, ...rest }: ButtonProps) {
  return (
    <button type="button" className={buttonClass({ appearance, size })} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}
