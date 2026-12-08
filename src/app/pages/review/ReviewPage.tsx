import { useState } from 'react';
import { AppShell } from '@/app/components/AppShell/AppShell';
import { NewSongLink } from '@/app/components/NewSongLink/NewSongLink';
import { SongNameForm } from '@/app/components/SongNameForm/SongNameForm';
import { useReturnFocus } from '@/app/hooks/useReturnFocus';
import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import { Badge } from '@/design-system/components/Badge/Badge';
import { Button } from '@/design-system/components/Button/Button';
import { useT } from '@/i18n/useT';
import { BackingPanel } from './components/BackingPanel/BackingPanel';
import { ScorePanel } from './components/ScorePanel/ScorePanel';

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
