import { Link, useLocation } from 'react-router';
import { PATHS, songPath } from '@/app/paths';
import { useProjectStore } from '@/core/project/projectStore';
import { useT } from '@/i18n/useT';
import './WorkflowNav.css';

const STEPS = [
  { page: 'import', label: 'workflow.import', shortLabel: 'workflow.importShort' },
  { page: 'review', label: 'workflow.review', shortLabel: 'workflow.reviewShort' },
  { page: 'edit', label: 'workflow.edit', shortLabel: 'workflow.editShort' },
  { page: 'practice', label: 'workflow.practice', shortLabel: 'workflow.practiceShort' },
] as const;

/** Steps for the open song. Until there is one, only the first two show and the second has nowhere to go. */
export function WorkflowNav() {
  const t = useT();
  const { pathname } = useLocation();
  const { open, job } = useProjectStore();
  const id = job ? undefined : open?.project.id;
  const current = pathname === PATHS.processing ? PATHS.import : pathname;
  const steps = id ? STEPS : STEPS.slice(0, 2);
  return (
    <nav aria-label={t('workflow.heading')}>
      <ol className="workflow">
        {steps.map(({ page, label, shortLabel }, i) => {
          const path = page === 'import' ? PATHS.import : id && songPath(id, page);
          const isCurrent = path === current;
          const done = page === 'import' && id && !isCurrent;
          const content = (
            <>
              <span className="workflow__number" aria-hidden="true">
                {done ? '✓' : `0${i + 1}`}
              </span>
              <span className="workflow__label" aria-hidden="true">
                {t(label)}
              </span>
              <span className="workflow__short" aria-hidden="true">
                {t(shortLabel)}
              </span>
              <span className="visually-hidden">{t(label)}</span>
            </>
          );
          return (
            <li key={page}>
              {path ? (
                <Link
                  to={path}
                  className={`workflow__step ${isCurrent ? 'workflow__step--current' : ''}`}
                  aria-current={isCurrent ? 'step' : undefined}
                >
                  {content}
                </Link>
              ) : (
                // biome-ignore lint/a11y/useSemanticElements lint/a11y/useFocusableInteractive: a step that is not open yet has nowhere to go.
                <span className="workflow__step workflow__step--disabled" role="link" aria-disabled="true">
                  {content}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
