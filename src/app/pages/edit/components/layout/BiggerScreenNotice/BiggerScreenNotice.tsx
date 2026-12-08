import { songPath } from '@/app/paths';
import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import { Button } from '@/design-system/components/actions/Button/Button';
import { ButtonLink } from '@/design-system/components/actions/ButtonLink/ButtonLink';
import { Icon } from '@/design-system/components/icons/Icon/Icon';
import { useT } from '@/i18n/useT';
import './BiggerScreenNotice.css';

/** Takes the editor's place on phones. */
export function BiggerScreenNotice() {
  const t = useT();
  const { saveFile } = useProjectStore();
  const { project } = useOpenProject();
  return (
    <section className="panel bigger-screen">
      <Icon name="bigger-screen" />
      <h2>{t('edit.small.title')}</h2>
      <p>{t('edit.small.text')}</p>
      <div className="actions">
        <Button appearance="primary" onClick={saveFile}>
          {t('file.saveShort')}
        </Button>
        <ButtonLink to={songPath(project.id, 'practice')}>{t('workflow.practice')}</ButtonLink>
      </div>
    </section>
  );
}
