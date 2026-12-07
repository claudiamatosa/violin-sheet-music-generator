import { formatTime } from '@/shared/format';
import { useT } from '@/i18n/useT';
import type { Song } from '@/import/songs/types';
import { Badge } from '@/design-system/components/Badge/Badge';
import { Button } from '@/design-system/components/Button/Button';
import './SongRow.css';

export function SongRow({ song, onImport }: { song: Song; onImport: (song: Song) => void }) {
  const t = useT();
  return (
    <li className="song-row">
      <div className="song-row__details">
        <strong translate="no">{song.title}</strong>
        <span>
          <span translate="no">{song.artist || t('finder.unknownArtist')} · {formatTime(song.seconds)}</span>{' '}
          <a href={song.sourceUrl} target="_blank" rel="noreferrer" aria-label={t('finder.sourceOf', { title: song.title })}>{t('finder.source')}</a>
        </span>
      </div>
      <Badge tone="positive" name>{song.licence}</Badge>
      <Button onClick={() => onImport(song)} aria-label={t('finder.importSong', { title: song.title })}>{t('finder.import')}</Button>
    </li>
  );
}
