import type { ReactNode } from 'react';
import './ScorePaper.css';

interface ScorePaperProps {
  title: string;
  part: string;
  /** Small print at the top left and right. */
  details: [left: string, right: string];
  children: ReactNode;
}

export function ScorePaper({ title, part, details: [left, right], children }: ScorePaperProps) {
  return (
    <div className="paper">
      <p className="paper__details">
        <span>{left}</span>
        <span>{right}</span>
      </p>
      <h3 translate="no">{title}</h3>
      <p className="paper__part">{part}</p>
      {children}
    </div>
  );
}
