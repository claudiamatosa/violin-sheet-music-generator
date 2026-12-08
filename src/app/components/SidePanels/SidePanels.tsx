import type { ReactNode } from 'react';
import './SidePanels.css';

/** The column beside a full score, on practice and edit. */
export function SidePanels({ children }: { children: ReactNode }) {
  return <div className="side-panels">{children}</div>;
}
