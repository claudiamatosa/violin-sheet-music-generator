import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import { Badge } from '@/design-system/components/Badge/Badge';
import { Button } from '@/design-system/components/Button/Button';
import { useT } from '@/i18n/useT';
import { fileSlug } from '@/shared/format';
import './PracticeFilePanel.css';

/** Saves the practice at the current playback position, in seconds. */
export function PracticeFilePanel({ position }: { position: number }) {
  const t = useT();
  const { save } = useProjectStore();
  const { project, openedFromFile } = useOpenProject();
  return (
    <section className="panel">
      <header className="practice-file">
        <h2>{t('practice.file')}</h2>
        {openedFromFile && <Badge tone="positive">{t('practice.opened')}</Badge>}
      </header>
      <p>
        <strong translate="no">{fileSlug(project.title)}.counterpart</strong>
        <br />
        {t('practice.fileHint')}
      </p>
      <Button onClick={() => save(position)}>{t('review.savePractice')}</Button>
    </section>
  );
}
