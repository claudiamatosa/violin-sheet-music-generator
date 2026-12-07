import type { ReactNode } from 'react';
import './Badge.css';

interface BadgeProps {
  tone?: 'neutral' | 'positive';
  /** A name or code that stays the same in every language. */
  name?: boolean;
  testId?: string;
  children: ReactNode;
}

export function Badge({ tone = 'neutral', name, testId, children }: BadgeProps) {
  return (
    <span className={`badge badge--${tone}`} data-testid={testId} translate={name ? 'no' : undefined}>
      {children}
    </span>
  );
}
