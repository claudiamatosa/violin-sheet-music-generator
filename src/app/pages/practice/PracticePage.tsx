import { useState } from 'react';
import { AppShell } from '@/app/components/layout/AppShell/AppShell';
import { SidePanels } from '@/app/components/layout/SidePanels/SidePanels';
import { AccompanimentPanel } from '@/app/components/playback/AccompanimentPanel/AccompanimentPanel';
import { BeatMarkerSwitch } from '@/app/components/playback/BeatMarkerSwitch/BeatMarkerSwitch';
import { FollowScore } from '@/app/components/playback/FollowScore/FollowScore';
import { RepeatPanel } from '@/app/components/playback/RepeatPanel/RepeatPanel';
import { SoundPanel } from '@/app/components/playback/SoundPanel/SoundPanel';
import { SpeedPanel } from '@/app/components/playback/SpeedPanel/SpeedPanel';
import { Transport } from '@/app/components/playback/Transport/Transport';
import { useScorePlayback } from '@/app/hooks/useScorePlayback';
import { useOpenProject } from '@/core/project/projectStore';
import { useT } from '@/i18n/useT';
import { FollowNotes } from './components/playback/FollowNotes/FollowNotes';
import { ScoreReader } from './components/score/ScoreReader/ScoreReader';

export function PracticePage() {
  const t = useT();
  const { project } = useOpenProject();
  const { playback, written, place, doing, repeat, marked, goTo } = useScorePlayback();
  const [follow, setFollow] = useState(true);

  return (
    <AppShell
      withSong
      breadcrumb={project.title}
      songCrumb
      eyebrow={t('practice.eyebrow')}
      title={t('practice.title', { title: project.title })}
      intro={t('practice.intro')}
    >
      <div className="columns columns--practice">
        <ScoreReader
          position={written}
          playing={playback.playing}
          follow={follow}
          beatMarker={project.settings.beatMarker}
          marked={marked}
          place={place}
          onChoose={goTo}
        />
        <SidePanels>
          <AccompanimentPanel />
          <SoundPanel />
          <SpeedPanel />
          <RepeatPanel repeat={repeat} />
          <FollowScore />
          <FollowNotes on={follow} onChange={setFollow} />
          <BeatMarkerSwitch />
        </SidePanels>
      </div>
      <Transport playback={playback} place={place} doing={doing} />
    </AppShell>
  );
}
