import { type Anchor, heightOf, xOf } from '@/app/components/score/ScoreView/geometry';
import type { DrawnMeasure } from '@/app/components/score/ScoreView/useDrawnScore';
import { DraftNote } from '@/app/pages/edit/components/score/DraftNote/DraftNote';
import { DraftRest } from '@/app/pages/edit/components/score/DraftRest/DraftRest';
import { useItemText } from '@/app/pages/edit/useItemText';
import { type Draft, draftPitch, MIDDLE_LINE } from '@/app/pages/edit/useScoreEditor';
import { useOpenProject } from '@/core/project/projectStore';
import { useT } from '@/i18n/useT';
import './ScoreDraft.css';
import { SIXTEENTH } from '@/core/score/ticks';

/** Room around the symbol for stems, flags and accidentals, in staff line gaps. */
const ROOM = 5;

interface ScoreDraftProps {
  draft: Draft;
  measures: DrawnMeasure[];
  anchors: Anchor[];
}

/** Shows where a new note or rest would go. */
export function ScoreDraft({ draft, measures, anchors }: ScoreDraftProps) {
  const t = useT();
  const text = useItemText();
  const { fifths } = useOpenProject().score.key;
  const measure = measures.find((m) => m.start <= draft.start && draft.start < m.end);
  if (!measure) return null;

  const isRest = draft.kind === 'rest';
  const { midi, alter } = draftPitch(draft, fifths);
  const left = xOf(measure, anchors, draft.start);
  const top = heightOf(measure, isRest ? MIDDLE_LINE : draft.place);
  return (
    <>
      <svg
        className="score-draft"
        style={{ left, top }}
        width={2 * ROOM * measure.gap}
        height={2 * ROOM * measure.gap}
        viewBox={`${-ROOM} ${-ROOM} ${2 * ROOM} ${2 * ROOM}`}
        aria-hidden="true"
      >
        {isRest ? (
          <DraftRest length={draft.length / SIXTEENTH} />
        ) : (
          <DraftNote length={draft.length / SIXTEENTH} alter={draft.alter} height={draft.place - MIDDLE_LINE} />
        )}
      </svg>
      <strong className="editable-score__label" style={{ left, top: Math.min(top, measure.top) }} role="status">
        {isRest ? t('ghost.rest') : text.pitch(midi, alter)}
        <span className="visually-hidden">, {text.place(draft.start)}</span>
      </strong>
    </>
  );
}
