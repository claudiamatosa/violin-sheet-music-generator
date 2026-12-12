import { useEffect, useEffectEvent, useState } from 'react';
import { SidePanels } from '@/app/components/layout/SidePanels/SidePanels';
import { AccompanimentPanel } from '@/app/components/playback/AccompanimentPanel/AccompanimentPanel';
import { BeatMarkerSwitch } from '@/app/components/playback/BeatMarkerSwitch/BeatMarkerSwitch';
import { FollowScore } from '@/app/components/playback/FollowScore/FollowScore';
import { RepeatPanel } from '@/app/components/playback/RepeatPanel/RepeatPanel';
import { SoundPanel } from '@/app/components/playback/SoundPanel/SoundPanel';
import { SpeedPanel } from '@/app/components/playback/SpeedPanel/SpeedPanel';
import { Transport } from '@/app/components/playback/Transport/Transport';
import { DifficultyChoice } from '@/app/components/score/DifficultyChoice/DifficultyChoice';
import { ScorePaper } from '@/app/components/score/ScorePaper/ScorePaper';
import { useScorePlayback } from '@/app/hooks/useScorePlayback';
import { ChangeStatus } from '@/app/pages/edit/components/messages/ChangeStatus/ChangeStatus';
import { EditorMessage } from '@/app/pages/edit/components/messages/EditorMessage/EditorMessage';
import { NotePanel } from '@/app/pages/edit/components/panels/NotePanel/NotePanel';
import { EditableScore } from '@/app/pages/edit/components/score/EditableScore/EditableScore';
import { EditorToolbar } from '@/app/pages/edit/components/toolbar/EditorToolbar/EditorToolbar';
import { ZoomControl } from '@/app/pages/edit/components/toolbar/ZoomControl/ZoomControl';
import { useScoreEditor } from '@/app/pages/edit/useScoreEditor';
import { useOpenProject } from '@/core/project/projectStore';
import { keyName, useT } from '@/i18n/useT';
import './EditorWorkspace.css';

export function EditorWorkspace() {
  const t = useT();
  const { project, score } = useOpenProject();
  const { title } = project;
  const editor = useScoreEditor();
  const [zoom, setZoom] = useState(1);
  const { playback, written, place, doing, repeat, marked, playFrom } = useScorePlayback();

  const onShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key !== 'z' && key !== 'y') return;
    // While a name is typed, these keys undo the typing.
    if (event.target instanceof HTMLInputElement && event.target.type === 'text') return;
    event.preventDefault();
    if (key === 'y' || event.shiftKey) editor.redo();
    else editor.undo();
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onShortcut(event);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);

  return (
    <>
      <div className="columns columns--practice">
        <section className="panel editor" aria-label={t('workflow.edit')}>
          <div className="editor__options">
            <DifficultyChoice onChange={() => editor.select(undefined)} />
            <ChangeStatus />
            <ZoomControl zoom={zoom} onChange={setZoom} />
          </div>
          <EditorToolbar editor={editor} />
          <div className="score-viewport">
            <ScorePaper
              heading="h2"
              title={title}
              part={t('score.soloInKey', { key: keyName(t, score.key) })}
              details={[t('score.titleAndPart', { title }), t('score.allMeasures', { last: score.measures })]}
            >
              <EditableScore
                editor={editor}
                zoom={zoom}
                playing={playback.playing ? written : undefined}
                beatMarker={project.settings.beatMarker}
                marked={marked}
              />
            </ScorePaper>
          </div>
          <EditorMessage editor={editor} />
        </section>
        <SidePanels>
          <NotePanel editor={editor} onPlayFrom={playFrom} />
          <AccompanimentPanel />
          <SoundPanel />
          <SpeedPanel />
          <RepeatPanel repeat={repeat} />
          <FollowScore />
          <BeatMarkerSwitch />
        </SidePanels>
      </div>
      <Transport playback={playback} place={place} doing={doing} />
    </>
  );
}
