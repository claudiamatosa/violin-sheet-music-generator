import type { ReactNode } from 'react';
import { Icon } from '@/design-system/components/icons/Icon/Icon';
import './Notice.css';

/** Says what went wrong, then offers the next thing to try. */
export function Notice({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="notice" role="alert">
      <Icon name="error" />
      <h2>{title}</h2>
      <p>{children}</p>
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
}
