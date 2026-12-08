import { PATHS } from '@/app/paths';
import { useProjectStore } from '@/core/project/projectStore';
import { Button } from '@/design-system/components/actions/Button/Button';
import { ButtonLink } from '@/design-system/components/actions/ButtonLink/ButtonLink';
import { Notice } from '@/design-system/components/feedback/Notice/Notice';
import { useT } from '@/i18n/useT';
import './SaveProblem.css';

/** Appears when the browser could not keep the latest changes. */
export function SaveProblem() {
  const t = useT();
  const { saving, saveFile } = useProjectStore();
  if (saving !== 'no-space' && saving !== 'blocked') return null;
  return (
    <div className="save-problem">
      <Notice
        title={t(`save.${saving}.title`)}
        actions={
          <>
            <Button appearance="primary" onClick={saveFile}>
              {t('file.save')}
            </Button>
            {saving === 'no-space' && <ButtonLink to={PATHS.songs}>{t('save.chooseSongs')}</ButtonLink>}
          </>
        }
      >
        {t(`save.${saving}.text`)}
      </Notice>
    </div>
  );
}
