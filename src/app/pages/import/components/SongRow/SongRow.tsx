import { useRef, useState } from 'react';
import type { Song } from '@/core/songs/types';
import { Badge } from '@/design-system/components/Badge/Badge';
import { Button } from '@/design-system/components/Button/Button';
import { PlayButton } from '@/design-system/components/PlayButton/PlayButton';
import { useT } from '@/i18n/useT';
import { formatTime } from '@/shared/format';
import './SongRow.css';

interface SongRowProps {
  song: Song;
  onImport: (song: Song) => void;
  /** Receives the player that has just started, so any other can be paused. */
  onPlay?: (audio: HTMLAudioElement) => void;
}

export function SongRow({ song, onImport, onPlay }: SongRowProps) {
  const t = useT();
  const audio = useRef<HTMLAudioElement>(null);
  const [status, setStatus] = useState<'paused' | 'playing' | 'failed'>('paused');
  const playing = status === 'playing';

  const toggle = () => {
    const player = audio.current;
    if (!player) return;
    if (playing) return player.pause();
    // A player that has failed stays that way until it is loaded again.
    if (player.error) player.load();
    // Pausing early also rejects this. Real failures arrive through onError.
    player.play().catch(() => undefined);
  };

  return (
    <li className="song-row">
      {/* The browser stops this when the row leaves the page. */}
      {/* biome-ignore lint/a11y/useMediaCaption: the song library has no lyrics to show. */}
      <audio
        ref={audio}
        src={song.audioUrl}
        preload="none"
        onPlay={(event) => {
          setStatus('playing');
          onPlay?.(event.currentTarget);
        }}
        // A failed song also pauses, just after the error.
        onPause={(event) => setStatus(event.currentTarget.error ? 'failed' : 'paused')}
        onError={() => setStatus('failed')}
      />
      <PlayButton
        surface="song"
        playing={playing}
        onClick={toggle}
        aria-label={t(playing ? 'finder.pauseSong' : 'finder.playSong', { title: song.title })}
      />
      <div className="song-row__details">
        <strong translate="no">{song.title}</strong>
        <span>
          <span translate="no">
            {song.artist || t('finder.unknownArtist')} · {formatTime(song.seconds)}
          </span>{' '}
          <a
            href={song.sourceUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={t('finder.sourceOf', { title: song.title })}
          >
            {t('finder.source')}
          </a>
        </span>
        {status === 'failed' && (
          <p className="song-row__error" role="alert">
            {t('finder.playFailed')}
          </p>
        )}
      </div>
      <Badge tone="positive" name>
        {song.licence}
      </Badge>
      <Button onClick={() => onImport(song)} aria-label={t('finder.importSong', { title: song.title })}>
        {t('finder.import')}
      </Button>
    </li>
  );
}
