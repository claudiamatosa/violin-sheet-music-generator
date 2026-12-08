import { AppShell } from '@/app/components/AppShell/AppShell';
import { BackToReview } from '@/app/components/BackToReview/BackToReview';
import { useOpenProject } from '@/core/project/projectStore';
import { useT } from '@/i18n/useT';
import { SMALL_SCREEN, useMediaQuery } from '@/shared/useMediaQuery';
import { BiggerScreenNotice } from './components/BiggerScreenNotice/BiggerScreenNotice';
import { ChangeStatus } from './components/ChangeStatus/ChangeStatus';
import { EditorWorkspace } from './components/EditorWorkspace/EditorWorkspace';

export function EditPage() {
  const t = useT();
  const { project } = useOpenProject();
  const isSmall = useMediaQuery(SMALL_SCREEN);
  return (
    <AppShell
      withSong
      breadcrumb={project.title}
      songCrumb
      headerAction={<BackToReview />}
      eyebrow={t('edit.eyebrow')}
      title={t('edit.title', { title: project.title })}
      titleBadge={!isSmall && <ChangeStatus />}
      intro={t(isSmall ? 'edit.introSmall' : 'edit.intro')}
    >
      {isSmall ? <BiggerScreenNotice /> : <EditorWorkspace />}
    </AppShell>
  );
}
