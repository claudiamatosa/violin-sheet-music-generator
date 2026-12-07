import type { ReactNode } from 'react';
import { Icon } from '@/design-system/components/Icon/Icon';
import { useT } from '@/i18n/useT';
import { WorkflowNav } from '../WorkflowNav/WorkflowNav';
import './AppShell.css';

interface AppShellProps {
  hasScore?: boolean;
  breadcrumb: string;
  /** The breadcrumb is the song's own name. */
  songCrumb?: boolean;
  headerAction: ReactNode;
  eyebrow: string;
  title: string;
  /** The title is the song's own name. */
  songTitle?: boolean;
  titleBadge?: ReactNode;
  intro: ReactNode;
  children: ReactNode;
}

export function AppShell({
  hasScore = false,
  breadcrumb,
  songCrumb,
  headerAction,
  eyebrow,
  title,
  songTitle,
  titleBadge,
  intro,
  children,
}: AppShellProps) {
  const t = useT();
  return (
    <div className="shell">
      <aside className="sidebar">
        <p className="wordmark" translate="no">
          <span>
            <Icon name="signal" />
          </span>
          Counterpart
        </p>
        <p className="sidebar__heading">{t('workflow.heading')}</p>
        <WorkflowNav hasScore={hasScore} />
        <p className="sidebar__foot">
          <Icon name="signal" /> {t('app.tagline')}
        </p>
      </aside>
      <div className="workspace">
        <header className="workspace__header">
          <p>
            {t('app.crumb')} <Icon name="chevron" />{' '}
            <strong translate={songCrumb ? 'no' : undefined}>{breadcrumb}</strong>
          </p>
          {headerAction}
        </header>
        <main>
          <div className="heading">
            <p className="eyebrow">{eyebrow}</p>
            <div className="heading__row">
              <h1 translate={songTitle ? 'no' : undefined}>{title}</h1>
              {titleBadge}
            </div>
            <p>{intro}</p>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
