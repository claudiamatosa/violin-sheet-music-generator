import { useState } from 'react';
import { AppShell } from '@/app/components/AppShell/AppShell';
import { PATHS } from '@/app/paths';
import { useOpenProject } from '@/core/project/projectStore';
import { Badge } from '@/design-system/components/Badge/Badge';
import { ButtonLink } from '@/design-system/components/ButtonLink/ButtonLink';
import { useT } from '@/i18n/useT';
import { formatTime } from '@/shared/format';
import { AccompanimentPanel } from './components/AccompanimentPanel/AccompanimentPanel';
import { FollowNotes } from './components/FollowNotes/FollowNotes';
import { PracticeFilePanel } from './components/PracticeFilePanel/PracticeFilePanel';
import { ScoreReader } from './components/ScoreReader/ScoreReader';
import { Transport } from './components/Transport/Transport';
import { usePracticePlayback } from './usePracticePlayback';
import './PracticePage.css';

export function PracticePage() {
  const t = useT();
  const { project, score } = useOpenProject();
  const { playback, written, measure, beat } = usePracticePlayback();
  const [follow, setFollow] = useState(true);

  return (
    <AppShell
      hasScore
      breadcrumb={project.title}
      songCrumb
      headerAction={
        <ButtonLink to={PATHS.review}>
          <span aria-hidden="true">←</span> {t('practice.back')}
        </ButtonLink>
      }
      eyebrow={t('practice.eyebrow')}
      title={t('practice.title', { title: project.title })}
      titleBadge={<Badge>{t('practice.length', { time: formatTime(project.duration) })}</Badge>}
      intro={t('practice.intro')}
    >
      <div className="columns columns--practice">
        <ScoreReader position={follow ? written : undefined} />
        <div className="practice-controls">
          <AccompanimentPanel />
          <FollowNotes on={follow} onChange={setFollow} />
          <PracticeFilePanel position={playback.position} />
        </div>
      </div>
      <Transport playback={playback} place={t('practice.place', { measure, total: score.measures, beat })} />
    </AppShell>
  );
}
