import { useEffect, useRef } from 'react';
import { BeatMarker } from '@/app/components/playback/BeatMarker/BeatMarker';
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

  return (
    <div ref={canvas} className="score-canvas" role="img" aria-label={label}>
      <div ref={host} className="score-view" />
      {beat !== undefined && position !== undefined && (
        <BeatMarker position={position} measures={drawn.measures} anchors={anchors} beat={beat} />
      )}
    </div>
  );
}
