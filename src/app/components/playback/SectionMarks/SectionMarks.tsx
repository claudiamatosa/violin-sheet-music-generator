import type { DrawnMeasure } from '@/app/components/score/ScoreView/useDrawnScore';
import './SectionMarks.css';

/** How far the band reaches above and below the staff, in staff line gaps. */
const MARGIN = 1;

interface SectionMarksProps {
  /** Written positions where the section starts and ends, in ticks. */
  from: number;
  to: number;
  measures: DrawnMeasure[];
}

/** A band behind the measures that are played on repeat, with an edge where the section starts and ends. */
export function SectionMarks({ from, to, measures }: SectionMarksProps) {
  return measures
    .filter((measure) => measure.start < to && measure.end > from)
    .map(({ start, end, left, right, top, gap }) => (
      <span
        key={start}
        className={`section-mark ${start <= from ? 'section-mark--first' : ''} ${end >= to ? 'section-mark--last' : ''}`}
        data-testid="section-mark"
        style={{ left, width: right - left, top: top - MARGIN * gap, height: (4 + 2 * MARGIN) * gap }}
      />
    ));
}
