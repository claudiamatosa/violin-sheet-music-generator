import type { Playback } from '@/core/audio/usePlayback';
import { PlayButton } from '@/design-system/components/actions/PlayButton/PlayButton';
import { Slider } from '@/design-system/components/forms/Slider/Slider';
import { useT } from '@/i18n/useT';
import { formatTime } from '@/shared/format';
import './Transport.css';

interface TransportProps {
  playback: Playback;
  /** Where in the score it is. */
  place: string;
  /** What playback is doing, such as "Ready to play". */
  doing: string;
}

export function Transport({ playback, place, doing }: TransportProps) {
  const t = useT();
  const { position, duration, speed, playing, toggle, seek } = playback;
  return (
    <section className="transport" aria-label={t('practice.playback')}>
      <PlayButton
        surface="score"
        playing={playing}
        onClick={toggle}
        aria-label={t(playing ? 'action.pause' : 'action.play')}
      />
      <p>
        <strong>{doing}</strong>
        <span data-testid="measure">{place}</span>
      </p>
      <Slider
        label={t('practice.position')}
        valueText={formatTime(position / speed)}
        min={0}
        max={duration}
        step={0.1}
        value={position}
        onChange={seek}
      />
      <span className="transport__time" data-testid="playback-time">
        {formatTime(position / speed)} / {formatTime(duration / speed)}
      </span>
    </section>
  );
}
