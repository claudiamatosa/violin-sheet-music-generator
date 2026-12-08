import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { PATHS } from '@/app/paths';
import { Icon } from '@/design-system/components/Icon/Icon';
import { useT } from '@/i18n/useT';
import { SMALL_SCREEN, useMediaQuery } from '@/shared/useMediaQuery';
import { FileActions } from '../FileActions/FileActions';
import { SaveProblem } from '../SaveProblem/SaveProblem';
import { WorkflowNav } from '../WorkflowNav/WorkflowNav';
import './AppShell.css';

interface AppShellProps {
  /** The page belongs to the open song, so it shows whether the song is saved. */
  withSong?: boolean;
  /** This page, after "Your songs". Left out on that page itself. */
  breadcrumb?: string;
  /** The breadcrumb is the song's own name. */
  songCrumb?: boolean;
  headerAction?: ReactNode;
  eyebrow: string;
  title: string;
  /** The title is the song's own name. */
  songTitle?: boolean;
  /** Shown in place of the title, such as a form to change it. */
  titleForm?: ReactNode;
  titleBadge?: ReactNode;
  intro: ReactNode;
  children: ReactNode;
}

export function AppShell({
  withSong = false,
  breadcrumb,
  songCrumb,
  headerAction,
  eyebrow,
  title,
  songTitle,
  titleForm,
  titleBadge,
  intro,
  children,
}: AppShellProps) {
  const t = useT();
  const isSmall = useMediaQuery(SMALL_SCREEN);
  const actionsInHeading = withSong && isSmall;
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
        <WorkflowNav />
        <p className="sidebar__foot">
          <Icon name="signal" /> {t('app.tagline')}
        </p>
      </aside>
      <div className="workspace">
        <header className="workspace__header">
          <p>
            {breadcrumb ? (
              <>
                <Link to={PATHS.songs}>{t('app.crumb')}</Link> <Icon name="chevron" />{' '}
                <strong translate={songCrumb ? 'no' : undefined}>{breadcrumb}</strong>
              </>
            ) : (
              t('app.crumb')
            )}
          </p>
          <div className="workspace__actions">
            {!actionsInHeading && <FileActions song={withSong} />}
            {headerAction}
          </div>
        </header>
        <main>
          <div className="heading">
            <p className="eyebrow">{eyebrow}</p>
            <div className="heading__row">
              <h1 className={titleForm ? 'visually-hidden' : undefined} translate={songTitle ? 'no' : undefined}>
                {title}
              </h1>
              {titleForm ?? titleBadge}
            </div>
            <p>{intro}</p>
            {actionsInHeading && <FileActions song narrow />}
          </div>
          {withSong && <SaveProblem />}
          {children}
        </main>
      </div>
    </div>
  );
}
