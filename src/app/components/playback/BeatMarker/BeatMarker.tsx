import { type Anchor, xOf } from '@/app/components/score/ScoreView/geometry';
import type { DrawnMeasure } from '@/app/components/score/ScoreView/useDrawnScore';
import './BeatMarker.css';

/** A beat, in sixteenths. */
const BEAT = 4;
/** How far the band reaches past the middle of the first note, in staff line gaps. */
const MARGIN = 1;

interface BeatMarkerProps {
  /** Written position being played, in sixteenths. */
  position: number;
  measures: DrawnMeasure[];
  anchors: Anchor[];
}

/** A quiet band behind the beat being played. It moves once a beat, so it can be counted from the corner of an eye. */
export function BeatMarker({ position, measures, anchors }: BeatMarkerProps) {
  const measure = measures.find((m) => m.start <= position && position < m.end);
  if (!measure) return null;
  const start = measure.start + Math.floor((position - measure.start) / BEAT) * BEAT;
  const { gap, top } = measure;
  const left = xOf(measure, anchors, start) - MARGIN * gap;
  const end = start + BEAT;
  const right = end >= measure.end ? measure.right : xOf(measure, anchors, end) - MARGIN * gap;
  return (
    <span
      className="beat-marker"
      data-testid="beat-marker"
      data-beat={(start - measure.start) / BEAT + 1}
      style={{ left, width: Math.max(gap, right - left), top: top - gap, height: 6 * gap }}
    />
  );
}
