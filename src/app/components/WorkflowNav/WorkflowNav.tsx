import { NavLink, useLocation } from 'react-router';
import { PATHS } from '@/app/paths';
import { useT } from '@/i18n/useT';
import './WorkflowNav.css';

const STEPS = [
  { path: PATHS.import, label: 'workflow.import', shortLabel: 'workflow.importShort' },
  { path: PATHS.review, label: 'workflow.review', shortLabel: 'workflow.reviewShort' },
  { path: PATHS.practice, label: 'workflow.practice', shortLabel: 'workflow.practiceShort' },
] as const;

/** Later steps open once there is a score. Practice appears when it is in use. */
export function WorkflowNav({ hasScore }: { hasScore: boolean }) {
  const t = useT();
  const { pathname } = useLocation();
  const current = pathname === PATHS.processing ? PATHS.import : pathname;
  const steps = STEPS.filter(({ path }) => path !== PATHS.practice || current === path);
  return (
    <nav aria-label={t('workflow.heading')}>
      <ol className="workflow">
        {steps.map(({ path, label, shortLabel }, i) => {
          const isCurrent = path === current;
          const done = path === PATHS.import && hasScore && !isCurrent;
          const content = (
            <>
              <span className="workflow__number" aria-hidden="true">{done ? '✓' : `0${i + 1}`}</span>
              <span className="workflow__label" aria-hidden="true">{t(label)}</span>
              <span className="workflow__short" aria-hidden="true">{t(shortLabel)}</span>
              <span className="visually-hidden">{t(label)}</span>
            </>
          );
          return (
            <li key={path}>
              {isCurrent || hasScore ? (
                <NavLink to={path} end className={`workflow__step ${isCurrent ? 'workflow__step--current' : ''}`} aria-current={isCurrent ? 'step' : undefined}>{content}</NavLink>
              ) : (
                <span className="workflow__step workflow__step--disabled" role="link" aria-disabled="true">{content}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
