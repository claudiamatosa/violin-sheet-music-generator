import { type ReactNode, useEffect } from 'react';
import { Link } from 'react-router';
import { SongsLink } from '@/app/components/navigation/SongsLink/SongsLink';
import { WorkflowNav } from '@/app/components/navigation/WorkflowNav/WorkflowNav';
import { FileActions } from '@/app/components/saving/FileActions/FileActions';
import { SaveProblem } from '@/app/components/saving/SaveProblem/SaveProblem';
import { PATHS } from '@/app/paths';
import { Icon } from '@/design-system/components/icons/Icon/Icon';
import { useT } from '@/i18n/useT';
import { SMALL_SCREEN, useMediaQuery } from '@/shared/useMediaQuery';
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

/** The address after # is the page's own, so the link moves focus itself. */
function skipToContent(event: { preventDefault: () => void }) {
  event.preventDefault();
  document.getElementById('content')!.focus();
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
  useEffect(() => {
    document.title = t('app.pageTitle', { page: title, app: 'Counterpoint' });
  }, [title, t]);
  const actionsInHeading = withSong && isSmall;
  return (
    <div className="shell">
      {/* biome-ignore lint/a11y/useValidAnchor: it goes to a place on this page, but the router owns the address. */}
      <a className="skip-link" href="#content" onClick={skipToContent}>
        {t('app.skip')}
      </a>
      <aside className="sidebar">
        <p className="wordmark" translate="no">
          <span>
            <Icon name="signal" />
          </span>
          Counterpoint
        </p>
        <SongsLink />
        <p className="sidebar__heading">{t('workflow.heading')}</p>
        <WorkflowNav />
        <p className="sidebar__foot">
          <Icon name="signal" /> {t('app.tagline')}
        </p>
      </aside>
      <div className="workspace">
        <header className="workspace__header">
          <nav aria-label={t('app.breadcrumb')}>
            {breadcrumb ? (
              <>
                <Link to={PATHS.songs}>{t('app.crumb')}</Link> <Icon name="chevron" />{' '}
                <strong aria-current="page" translate={songCrumb ? 'no' : undefined}>
                  {breadcrumb}
                </strong>
              </>
            ) : (
              <span aria-current="page">{t('app.crumb')}</span>
            )}
          </nav>
          <div className="workspace__actions">
            {!actionsInHeading && <FileActions song={withSong} />}
            {headerAction}
          </div>
        </header>
        <main id="content" tabIndex={-1}>
          <div className="heading">
            <p className="eyebrow">{eyebrow}</p>
            <div className="heading__row">
              <h1
                tabIndex={-1}
                className={titleForm ? 'visually-hidden' : undefined}
                translate={songTitle ? 'no' : undefined}
              >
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
