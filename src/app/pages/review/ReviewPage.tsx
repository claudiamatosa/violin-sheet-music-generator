import { AppShell } from '@/app/components/layout/AppShell/AppShell';
import { NewSongLink } from '@/app/components/navigation/NewSongLink/NewSongLink';
import { useSongRename } from '@/app/hooks/useSongRename';
import { useOpenProject } from '@/core/project/projectStore';
import { Badge } from '@/design-system/components/feedback/Badge/Badge';
import { useT } from '@/i18n/useT';
import { BackingPanel } from './components/backing/BackingPanel/BackingPanel';
import { ScorePanel } from './components/score/ScorePanel/ScorePanel';

export function ReviewPage() {
  const t = useT();
  const { title } = useOpenProject().project;
  const { renameButton, renameForm } = useSongRename();

  return (
    <AppShell
      withSong
      breadcrumb={title}
      songCrumb
      headerAction={<NewSongLink />}
      eyebrow={t('review.eyebrow')}
      title={title}
      songTitle
      titleForm={renameForm}
      titleBadge={
        <>
          <Badge tone="positive">{t('review.ready')}</Badge>
          {renameButton}
        </>
      }
      intro={t('review.intro')}
    >
      <div className="columns columns--review">
        <ScorePanel />
        <BackingPanel />
      </div>
    </AppShell>
  );
}
