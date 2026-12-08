import { AppShell } from '@/app/components/layout/AppShell/AppShell';
import { BackToReview } from '@/app/components/navigation/BackToReview/BackToReview';
import { useSongRename } from '@/app/hooks/useSongRename';
import { useOpenProject } from '@/core/project/projectStore';
import { useT } from '@/i18n/useT';
import { SMALL_SCREEN, useMediaQuery } from '@/shared/useMediaQuery';
import { BiggerScreenNotice } from './components/layout/BiggerScreenNotice/BiggerScreenNotice';
import { EditorWorkspace } from './components/layout/EditorWorkspace/EditorWorkspace';
import { ChangeStatus } from './components/messages/ChangeStatus/ChangeStatus';

export function EditPage() {
  const t = useT();
  const { project } = useOpenProject();
  const isSmall = useMediaQuery(SMALL_SCREEN);
  const { renameButton, renameForm } = useSongRename();
  return (
    <AppShell
      withSong
      breadcrumb={project.title}
      songCrumb
      headerAction={<BackToReview />}
      eyebrow={t('edit.eyebrow')}
      title={t('edit.title', { title: project.title })}
      titleForm={isSmall ? undefined : renameForm}
      titleBadge={
        !isSmall && (
          <>
            {renameButton}
            <ChangeStatus />
          </>
        )
      }
      intro={t(isSmall ? 'edit.introSmall' : 'edit.intro')}
    >
      {isSmall ? <BiggerScreenNotice /> : <EditorWorkspace />}
    </AppShell>
  );
}
