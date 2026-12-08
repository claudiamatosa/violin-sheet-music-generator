import type { Playback } from '@/core/audio/usePlayback';
import { PlayButton } from '@/design-system/components/actions/PlayButton/PlayButton';
import { useT } from '@/i18n/useT';
import { formatTime } from '@/shared/format';
import './Transport.css';

export function Transport({ playback, place }: { playback: Playback; place: string }) {
  const t = useT();
  const { position, duration, playing, toggle, seek } = playback;
  return (
    <section className="transport" aria-label={t('practice.playback')}>
      <PlayButton
        surface="score"
        playing={playing}
        onClick={toggle}
        aria-label={t(playing ? 'action.pause' : 'action.play')}
      />
      <p>
        <strong>{t(playing ? 'practice.playing' : 'practice.ready')}</strong>
        <span data-testid="measure">{place}</span>
      </p>
      <input
        type="range"
        aria-label={t('practice.position')}
        min={0}
        max={duration}
        step={0.1}
        value={position}
        aria-valuetext={formatTime(position)}
        style={{ '--played': `${(100 * position) / (duration || 1)}%` } as React.CSSProperties}
        onChange={(e) => seek(Number(e.target.value))}
      />
      <span className="transport__time" data-testid="playback-time">
        {formatTime(position)} / {formatTime(duration)}
      </span>
    </section>
  );
}
