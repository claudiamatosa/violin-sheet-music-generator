import { useState } from 'react';
import { AppShell } from '@/app/components/AppShell/AppShell';
import { BackToReview } from '@/app/components/BackToReview/BackToReview';
import { SidePanels } from '@/app/components/SidePanels/SidePanels';
import { Transport } from '@/app/components/Transport/Transport';
import { useScorePlayback } from '@/app/hooks/useScorePlayback';
import { useOpenProject } from '@/core/project/projectStore';
import { Badge } from '@/design-system/components/Badge/Badge';
import { useT } from '@/i18n/useT';
import { formatTime } from '@/shared/format';
import { AccompanimentPanel } from './components/AccompanimentPanel/AccompanimentPanel';
import { FollowNotes } from './components/FollowNotes/FollowNotes';
import { ScoreReader } from './components/ScoreReader/ScoreReader';

export function PracticePage() {
  const t = useT();
  const { project } = useOpenProject();
  const { accompaniment } = project.settings;
  const { playback, written, place } = useScorePlayback({
    backing: accompaniment.startsWith('backing') ? 0.7 : 0,
    metronome: accompaniment.endsWith('metronome') ? 0.8 : 0,
  });
  const [follow, setFollow] = useState(true);

  return (
    <AppShell
      withSong
      breadcrumb={project.title}
      songCrumb
      headerAction={<BackToReview />}
      eyebrow={t('practice.eyebrow')}
      title={t('practice.title', { title: project.title })}
      titleBadge={<Badge>{t('practice.length', { time: formatTime(project.duration) })}</Badge>}
      intro={t('practice.intro')}
    >
      <div className="columns columns--practice">
        <ScoreReader position={follow ? written : undefined} />
        <SidePanels>
          <AccompanimentPanel />
          <FollowNotes on={follow} onChange={setFollow} />
        </SidePanels>
      </div>
      <Transport playback={playback} place={place} />
    </AppShell>
  );
}
