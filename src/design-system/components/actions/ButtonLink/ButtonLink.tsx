import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { type ButtonLook, buttonClass } from '@/design-system/components/actions/Button/buttonLook';
import '@/design-system/components/actions/Button/Button.css';

type ButtonLinkProps = Pick<ButtonLook, 'appearance'> & {
  to: string;
  /** For screen readers, when the visible words need more context. */
  label?: string;
  children: ReactNode;
};

/** Goes to another page, so it is a link that looks like a button. */
export function ButtonLink({ appearance, to, label, children }: ButtonLinkProps) {
  return (
    <Link to={to} aria-label={label} className={buttonClass({ appearance })}>
      {children}
    </Link>
  );
}
