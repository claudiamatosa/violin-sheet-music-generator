import { useEffect, useEffectEvent, useState } from 'react';
import { AccompanimentPanel } from '@/app/components/AccompanimentPanel/AccompanimentPanel';
import { DifficultyChoice } from '@/app/components/DifficultyChoice/DifficultyChoice';
import { FollowScore } from '@/app/components/FollowScore/FollowScore';
import { ScorePaper } from '@/app/components/ScorePaper/ScorePaper';
import { SidePanels } from '@/app/components/SidePanels/SidePanels';
import { Transport } from '@/app/components/Transport/Transport';
import { useScorePlayback } from '@/app/hooks/useScorePlayback';
import { useScoreEditor } from '@/app/pages/edit/useScoreEditor';
import { useOpenProject } from '@/core/project/projectStore';
import { keyName, useT } from '@/i18n/useT';
import { EditableScore } from '../EditableScore/EditableScore';
import { EditorMessage } from '../EditorMessage/EditorMessage';
import { EditorToolbar } from '../EditorToolbar/EditorToolbar';
import { NotePanel } from '../NotePanel/NotePanel';
import { ZoomControl } from '../ZoomControl/ZoomControl';
import './EditorWorkspace.css';

export function EditorWorkspace() {
  const t = useT();
  const { project, score } = useOpenProject();
  const { title } = project;
  const editor = useScoreEditor();
  const [zoom, setZoom] = useState(1);
  const { playback, written, place, playFrom } = useScorePlayback();

  const onShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key !== 'z' && key !== 'y') return;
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
              <EditableScore editor={editor} zoom={zoom} playing={playback.playing ? written : undefined} />
            </ScorePaper>
          </div>
          <EditorMessage editor={editor} />
        </section>
        <SidePanels>
          <NotePanel editor={editor} onPlayFrom={playFrom} />
          <AccompanimentPanel />
          <FollowScore />
        </SidePanels>
      </div>
      <Transport playback={playback} place={place} />
    </>
  );
}
