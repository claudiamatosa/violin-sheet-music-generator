import type { SavedSong } from '@/core/project/library';
import { SongRow } from '../SongRow/SongRow';
import './SongList.css';

export function SongList({ songs, label }: { songs: SavedSong[]; label: string }) {
  return (
    <ul className="song-list" aria-label={label}>
      {songs.map((song) => (
        <SongRow key={song.id} song={song} />
      ))}
    </ul>
  );
}
