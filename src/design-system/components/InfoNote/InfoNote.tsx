import type { ReactNode } from 'react';
import './InfoNote.css';

interface InfoNoteProps {
  title: string;
  /** Where the title comes in the page's outline. */
  heading?: 'h2' | 'h3';
  /** A button, when there is something optional to do. */
  action?: ReactNode;
  children: ReactNode;
}

/** Something worth knowing that needs no attention now. */
export function InfoNote({ title, heading: Heading = 'h2', action, children }: InfoNoteProps) {
  return (
    <section className="info-note">
      <Heading>{title}</Heading>
      <p>{children}</p>
      {action}
    </section>
  );
}
