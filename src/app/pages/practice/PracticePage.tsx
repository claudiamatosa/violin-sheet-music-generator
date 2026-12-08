import { useState } from 'react';
import { AppShell } from '@/app/components/layout/AppShell/AppShell';
import { SidePanels } from '@/app/components/layout/SidePanels/SidePanels';
import { BackToReview } from '@/app/components/navigation/BackToReview/BackToReview';
import { AccompanimentPanel } from '@/app/components/playback/AccompanimentPanel/AccompanimentPanel';
import { FollowScore } from '@/app/components/playback/FollowScore/FollowScore';
import { Transport } from '@/app/components/playback/Transport/Transport';
import { useScorePlayback } from '@/app/hooks/useScorePlayback';
import { useOpenProject } from '@/core/project/projectStore';
import { Badge } from '@/design-system/components/feedback/Badge/Badge';
import { useT } from '@/i18n/useT';
import { formatTime } from '@/shared/format';
import { FollowNotes } from './components/playback/FollowNotes/FollowNotes';
import { ScoreReader } from './components/score/ScoreReader/ScoreReader';

export function PracticePage() {
  const t = useT();
  const { project } = useOpenProject();
  const { playback, written, place } = useScorePlayback();
  const [follow, setFollow] = useState(true);

  return (
    <AppShell
      withSong
      breadcrumb={project.title}
      songCrumb
      headerAction={<BackToReview />}
      eyebrow={t('practice.eyebrow')}
      title={t('practice.title', { title: project.title })}
      titleBadge={<Badge>{t('practice.length', { time: formatTime(playback.duration) })}</Badge>}
      intro={t('practice.intro')}
    >
      <div className="columns columns--practice">
        <ScoreReader position={follow ? written : undefined} playing={playback.playing} />
        <SidePanels>
          <AccompanimentPanel />
          <FollowScore />
          <FollowNotes on={follow} onChange={setFollow} />
        </SidePanels>
      </div>
      <Transport playback={playback} place={place} />
    </AppShell>
  );
}
