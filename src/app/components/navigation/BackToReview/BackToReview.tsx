import { songPath } from '@/app/paths';
import { useOpenProject } from '@/core/project/projectStore';
import { ButtonLink } from '@/design-system/components/actions/ButtonLink/ButtonLink';
import { useT } from '@/i18n/useT';

export function BackToReview() {
  const t = useT();
  const { project } = useOpenProject();
  return (
    <ButtonLink to={songPath(project.id, 'review')}>
      <span aria-hidden="true">←</span> {t('practice.back')}
    </ButtonLink>
  );
}
