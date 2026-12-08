import { useMemo } from 'react';
import type { Playback } from '@/core/audio/usePlayback';
import { PlayButton } from '@/design-system/components/actions/PlayButton/PlayButton';
import { useT } from '@/i18n/useT';
import { formatTime } from '@/shared/format';
import { BARS, waveformPeaks } from './waveformPeaks';
import './AudioPlayer.css';

export function AudioPlayer({
  title,
  samples,
  playback,
}: {
  title: string;
  samples: Float32Array;
  playback: Playback;
}) {
  const t = useT();
  const peaks = useMemo(() => waveformPeaks(samples), [samples]);
  const { position, duration, playing, toggle, seek } = playback;
  const played = duration ? position / duration : 0;
  return (
    <section className="player" aria-label={title}>
      <p className="player__header">
        <strong>{title}</strong>
        <span>{t('player.stereo')}</span>
      </p>
      <div className="player__wave">
        <svg viewBox={`0 0 ${BARS * 4} 80`} preserveAspectRatio="none" aria-hidden="true">
          {peaks.map((p, i) => {
            const height = Math.max(2, p * 72);
            return (
              <rect
                // biome-ignore lint/suspicious/noArrayIndexKey: a bar is its place in the track.
                key={i}
                className={i / BARS < played ? 'played' : ''}
                x={i * 4}
                y={40 - height / 2}
                width={2}
                height={height}
                rx={1}
              />
            );
          })}
        </svg>
        <input
          type="range"
          aria-label={t('player.position')}
          min={0}
          max={duration}
          step={0.1}
          value={position}
          aria-valuetext={formatTime(position)}
          onChange={(e) => seek(Number(e.target.value))}
        />
      </div>
      <p className="player__scale" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i}>{formatTime((duration * i) / 3)}</span>
        ))}
      </p>
      <div className="player__controls">
        <PlayButton
          surface="backing"
          playing={playing}
          onClick={toggle}
          aria-label={t(playing ? 'action.pause' : 'action.play')}
        />
        <span data-testid="playback-time">
          {formatTime(position)} / {formatTime(duration)}
        </span>
      </div>
    </section>
  );
}
