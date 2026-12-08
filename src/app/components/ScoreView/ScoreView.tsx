import { useEffect } from 'react';
import { highlight, keepInView } from './highlight';
import { useDrawnScore } from './useDrawnScore';
import './ScoreView.css';

interface ScoreViewProps {
  musicXml: string;
  label: string;
  /** Show only these bars, counted from 1. */
  firstBar?: number;
  lastBar?: number;
  /** Written position in sixteenths; the note sounding there is highlighted and kept in view. */
  position?: number;
}

export function ScoreView({ musicXml, label, firstBar, lastBar, position }: ScoreViewProps) {
  const { host, drawn } = useDrawnScore(musicXml, { firstBar, lastBar });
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

  return <div ref={host} className="score-view" role="img" aria-label={label} />;
}
