import { AppShell } from '@/app/components/AppShell/AppShell';
import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import { Badge } from '@/design-system/components/Badge/Badge';
import { Button } from '@/design-system/components/Button/Button';
import { useT } from '@/i18n/useT';
import { BackingPanel } from './components/BackingPanel/BackingPanel';
import { ScorePanel } from './components/ScorePanel/ScorePanel';

export function ReviewPage() {
  const t = useT();
  const { project } = useOpenProject();
  const { discard } = useProjectStore();
  const startAgain = () => {
    if (window.confirm(t('review.confirmNew'))) discard();
  };

  return (
    <AppShell
      hasScore
      breadcrumb={project.title}
      songCrumb
      headerAction={
        <Button onClick={startAgain}>
          <span aria-hidden="true">+</span> {t('review.new')}
        </Button>
      }
      eyebrow={t('review.eyebrow')}
      title={project.title}
      songTitle
      titleBadge={<Badge tone="positive">{t('review.ready')}</Badge>}
      intro={t('review.intro')}
    >
      <div className="columns columns--review">
        <ScorePanel />
        <BackingPanel />
      </div>
    </AppShell>
  );
}
