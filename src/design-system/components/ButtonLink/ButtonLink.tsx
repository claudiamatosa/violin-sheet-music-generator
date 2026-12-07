import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { type ButtonLook, buttonClass } from '../Button/buttonLook';
import '../Button/Button.css';

type ButtonLinkProps = Pick<ButtonLook, 'appearance'> & { to: string; children: ReactNode };

/** Goes to another page, so it is a link that looks like a button. */
export function ButtonLink({ appearance, to, children }: ButtonLinkProps) {
  return (
    <Link to={to} className={buttonClass({ appearance })}>
      {children}
    </Link>
  );
}
