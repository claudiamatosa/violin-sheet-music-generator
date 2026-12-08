import type { ReactNode } from 'react';
import './ToolGroup.css';

interface ToolGroupProps {
  label: string;
  /** How many tools fit side by side. */
  columns: 2 | 3 | 4 | 6;
  /** Shares a row with the next group. */
  half?: boolean;
  children: ReactNode;
}

/** Editor tools under a heading, in a grid. Groups go inside a `tool-groups` element. */
export function ToolGroup({ label, columns, half, children }: ToolGroupProps) {
  return (
    <fieldset className={`tool-group ${half ? 'tool-group--half' : ''}`}>
      <legend>{label}</legend>
      <div className={`tool-group__tools tool-group__tools--${columns}`}>{children}</div>
    </fieldset>
  );
}
