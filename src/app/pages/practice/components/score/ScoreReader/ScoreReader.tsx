import { type KeyboardEvent, useState } from 'react';
import { ScorePaper } from '@/app/components/score/ScorePaper/ScorePaper';
import { ScoreView } from '@/app/components/score/ScoreView/ScoreView';
import { useOpenProject } from '@/core/project/projectStore';
import { beatAt } from '@/core/score/bars';
import { Badge } from '@/design-system/components/feedback/Badge/Badge';
import { keyName, useT } from '@/i18n/useT';
import { formatTime } from '@/shared/format';
import './ScoreReader.css';

interface ScoreReaderProps {
  /** The written place playback is at, in ticks. */
  position: number;
  playing?: boolean;
  /** Highlight what is played, and keep it in view. */
  follow?: boolean;
  /** Mark the beat while playing. */
  beatMarker?: boolean;
  /** The part that repeats, in ticks. */
  marked?: { from: number; to: number };
  /** The place in words, read out when a note is chosen. */
  place?: string;
  /** Moves playback to a note. */
  onChoose?: (start: number) => void;
}

/** How far playback can be from a chosen note and still be at it, in ticks. */
const AT_NOTE = 10;

/** The whole score in its own scrolling area, where notes can be chosen to start from. */
export function ScoreReader({
  position,
  playing,
  follow = true,
  beatMarker = true,
  marked,
  place,
  onChoose,
}: ScoreReaderProps) {
  const t = useT();
  const { project, score, musicXml, performance, fromSheet } = useOpenProject();
  const { title, settings } = project;
  const [chosen, setChosen] = useState<number>();
  const isAtChosen = !playing && chosen !== undefined && Math.abs(position - chosen) < AT_NOTE;
  const choose = (start: number) => {
    setChosen(start);
    onChoose?.(start);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const { notes } = score;
    const next =
      event.key === 'ArrowRight'
        ? notes.find((n) => n.start > position)
        : event.key === 'ArrowLeft'
          ? notes.findLast((n) => n.start < position - AT_NOTE)
          : undefined;
    if (!next) return;
    event.preventDefault();
    choose(next.start);
  };
  return (
    <section className="panel reader" aria-labelledby="reader-title">
      <header>
        <h2 id="reader-title">{t('score.full')}</h2>
        {!fromSheet && <Badge testId="difficulty">{t(`difficulty.${settings.difficulty}`)}</Badge>}
        <span>{t('score.length', { measures: score.measures, time: formatTime(performance.duration) })}</span>
      </header>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: the keyboard needs to reach an area that scrolls. */}
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: the arrow keys choose notes, as pressing them does. */}
      <section className="score-viewport" tabIndex={0} aria-label={t('practice.scroll')} onKeyDown={onKeyDown}>
        <ScorePaper
          title={title}
          part={t('score.soloInKey', { key: keyName(t, score.key) })}
          details={[t('score.titleAndPart', { title }), t('score.allMeasures', { last: score.measures })]}
        >
          <ScoreView
            musicXml={musicXml}
            label={t('practice.scoreLabel', { title })}
            position={follow || isAtChosen ? position : undefined}
            beat={playing && follow && beatMarker ? beatAt(score, position) : undefined}
            marked={marked}
            onChoose={choose}
          />
        </ScorePaper>
      </section>
      <p className="visually-hidden" aria-live="polite">
        {isAtChosen && place}
      </p>
    </section>
  );
}
