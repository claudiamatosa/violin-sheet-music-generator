import type { ReactNode } from 'react';
import './InfoNote.css';

interface InfoNoteProps {
  title: string;
  /** Where the title comes in the page's outline. */
  heading?: 'h2' | 'h3';
  children: ReactNode;
}

/** Something worth knowing that needs no action. */
export function InfoNote({ title, heading: Heading = 'h2', children }: InfoNoteProps) {
  return (
    <section className="info-note">
      <Heading>{title}</Heading>
      <p>{children}</p>
    </section>
  );
}
