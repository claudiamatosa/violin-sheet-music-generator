import { type MouseEvent, useEffect, useRef } from 'react';
import { BeatMarker } from '@/app/components/playback/BeatMarker/BeatMarker';
import { SectionMarks } from '@/app/components/playback/SectionMarks/SectionMarks';
import { anchorAt, measureAt } from './geometry';
import { highlight, keepInView } from './highlight';
import { useAnchors } from './useAnchors';
import { useDrawnScore } from './useDrawnScore';
import './ScoreView.css';

interface ScoreViewProps {
  musicXml: string;
  label: string;
  /** Show only these bars, counted from 1. */
  firstBar?: number;
  lastBar?: number;
  /** Centre the music when one line does not fill the width. */
  centred?: boolean;
  /** About how tall the score will be at a width, to keep room for it. */
  expectHeight?: (width: number) => number;
  /** Written position in sixteenths; the note sounding there is highlighted and kept in view. */
  position?: number;
  /** Also mark the beat at that position: how long a beat is there, in ticks. */
  beat?: number;
  /** A part that is played on repeat, as written positions in ticks. */
  marked?: { from: number; to: number };
  /** Pressing a note chooses it: where it starts, in ticks. The keyboard needs another way. */
  onChoose?: (start: number) => void;
}

export function ScoreView({
  musicXml,
  label,
  firstBar,
  lastBar,
  centred,
  expectHeight,
  position,
  beat,
  marked,
  onChoose,
}: ScoreViewProps) {
  const { host, drawn } = useDrawnScore(musicXml, { firstBar, lastBar, centred, expectHeight });
  const canvas = useRef<HTMLDivElement>(null);
  const anchors = useAnchors(drawn, canvas);
  const sounding =
    position === undefined
      ? undefined
      : drawn.items.find((n) => !n.isRest && n.start <= position && position < n.end)?.element;
  useEffect(() => {
    if (!sounding) return;
    const clear = highlight(sounding, 'current');
    keepInView(sounding);
    return clear;
  }, [sounding]);

  const choose = (event: MouseEvent) => {
    const origin = canvas.current!.getBoundingClientRect();
    const point = { x: event.clientX - origin.left, y: event.clientY - origin.top };
    const measure = measureAt(drawn, point);
    const notes = anchors.filter((a) => !a.isRest);
    const note = measure && anchorAt(measure, notes, point.x);
    if (note) onChoose?.(note.start);
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the area around it, which has focus, handles the arrow keys.
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: as above.
    <div
      ref={canvas}
      className={`score-canvas ${onChoose ? 'score-canvas--choosing' : ''}`}
      role="img"
      aria-label={label}
      onClick={onChoose && choose}
    >
      <div ref={host} className="score-view" />
      {beat !== undefined && position !== undefined && (
        <BeatMarker position={position} measures={drawn.measures} anchors={anchors} beat={beat} />
      )}
      {marked && <SectionMarks {...marked} measures={drawn.measures} />}
    </div>
  );
}
