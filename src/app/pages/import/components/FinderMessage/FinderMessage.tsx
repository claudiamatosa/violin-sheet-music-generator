import type { ReactNode } from 'react';
import './FinderMessage.css';

interface FinderMessageProps {
  title: string;
  text: string;
  error?: boolean;
  action?: ReactNode;
}

export function FinderMessage({ title, text, error, action }: FinderMessageProps) {
  return (
    <div className={`finder-message ${error ? 'finder-message--error' : ''}`} role={error ? 'alert' : undefined}>
      <p>
        <strong>{title}</strong>
        <span>{text}</span>
      </p>
      {action}
    </div>
  );
}
