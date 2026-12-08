import { useState } from 'react';
import { AppShell } from '@/app/components/layout/AppShell/AppShell';
import { NewSongLink } from '@/app/components/navigation/NewSongLink/NewSongLink';
import { SongNameForm } from '@/app/components/songs/SongNameForm/SongNameForm';
import { useReturnFocus } from '@/app/hooks/useReturnFocus';
import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import { Button } from '@/design-system/components/actions/Button/Button';
import { Badge } from '@/design-system/components/feedback/Badge/Badge';
import { useT } from '@/i18n/useT';
import { BackingPanel } from './components/backing/BackingPanel/BackingPanel';
import { ScorePanel } from './components/score/ScorePanel/ScorePanel';

export function ReviewPage() {
  const t = useT();
  const { id, title } = useOpenProject().project;
  const { renameSong } = useProjectStore();
  const [renaming, setRenaming] = useState(false);
  const renameButton = useReturnFocus(renaming);

  return (
    <AppShell
      withSong
      breadcrumb={title}
      songCrumb
      headerAction={<NewSongLink />}
      eyebrow={t('review.eyebrow')}
      title={title}
      songTitle
      titleForm={
        renaming ? (
          <SongNameForm
            title={title}
            onCancel={() => setRenaming(false)}
            onSave={(name) => {
              setRenaming(false);
              if (name !== title) void renameSong(id, name);
            }}
          />
        ) : undefined
      }
      titleBadge={
        <>
          <Badge tone="positive">{t('review.ready')}</Badge>
          <Button ref={renameButton} aria-label={t('songs.renameLabel', { title })} onClick={() => setRenaming(true)}>
            {t('songs.rename')}
          </Button>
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
