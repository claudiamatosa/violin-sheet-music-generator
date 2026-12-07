import { useProjectStore } from '@/core/project/projectStore';
import { Button } from '@/design-system/components/Button/Button';
import { useT } from '@/i18n/useT';
import './SaveForLater.css';

export function SaveForLater() {
  const t = useT();
  const { save } = useProjectStore();
  return (
    <section className="save-later">
      <h3>{t('review.saveForLater')}</h3>
      <p>{t('review.saveHint')}</p>
      <Button appearance="primary" onClick={() => save()}>
        {t('review.savePractice')}
      </Button>
    </section>
  );
}
