import { Link, useLocation } from 'react-router';
import { PATHS } from '@/app/paths';
import { Icon } from '@/design-system/components/icons/Icon/Icon';
import { useT } from '@/i18n/useT';
import '@/app/components/navigation/WorkflowNav/WorkflowNav.css';
import './SongsLink.css';

/** The way to earlier songs from every page. It looks like a workflow step, but stands apart because it isn't one. */
export function SongsLink() {
  const t = useT();
  const isCurrent = useLocation().pathname === PATHS.songs;
  return (
    <Link
      to={PATHS.songs}
      className={`songs-link workflow__step ${isCurrent ? 'workflow__step--current' : ''}`}
      aria-current={isCurrent ? 'page' : undefined}
    >
      <span className="workflow__number">
        <Icon name="songs" />
      </span>
      {t('songs.title')}
    </Link>
  );
}
