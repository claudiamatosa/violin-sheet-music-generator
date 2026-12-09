import type { ReactNode } from 'react';
import './InfoNote.css';

export interface InfoNoteItem {
  text: string;
  /** Opens in a new tab, so that nothing in progress is lost. */
  href?: string;
}

interface InfoNoteProps {
  title: string;
  /** Where the title comes in the page's outline. */
  heading?: 'h2' | 'h3';
  /** A button, when there is something optional to do. */
  action?: ReactNode;
  /** Lines after the text, each a link or plain text. */
  items?: InfoNoteItem[];
  /** Read out after each link, such as "opens in a new tab". */
  newTab?: string;
  children: ReactNode;
}

/** Something worth knowing that needs no attention now. */
export function InfoNote({ title, heading: Heading = 'h2', action, items, newTab, children }: InfoNoteProps) {
  return (
    <section className="info-note">
      <Heading>{title}</Heading>
      <p>{children}</p>
      {items?.length ? (
        <ul className="info-note__items">
          {items.map(({ text, href }) => (
            <li key={text}>
              {href ? (
                <a href={href} target="_blank" rel="noopener noreferrer">
                  {text}
                  {newTab && (
                    <>
                      {' '}
                      <span className="visually-hidden">({newTab})</span>
                    </>
                  )}
                </a>
              ) : (
                text
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {action}
    </section>
  );
}
