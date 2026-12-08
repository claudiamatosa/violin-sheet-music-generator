import type { ReactNode } from 'react';
import './ScorePaper.css';

interface ScorePaperProps {
  title: string;
  part: string;
  /** Small print at the top left and right. */
  details: [left: string, right: string];
  /** Where the title comes in the page's outline. */
  heading?: 'h2' | 'h3';
  children: ReactNode;
}

export function ScorePaper({
  title,
  part,
  details: [left, right],
  heading: Heading = 'h3',
  children,
}: ScorePaperProps) {
  return (
    <div className="paper">
      <p className="paper__details">
        <span>{left}</span>
        <span>{right}</span>
      </p>
      <Heading translate="no">{title}</Heading>
      <p className="paper__part">{part}</p>
      {children}
    </div>
  );
}
