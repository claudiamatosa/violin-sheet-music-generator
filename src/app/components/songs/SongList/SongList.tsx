import { SongRow } from '@/app/components/songs/SongRow/SongRow';
import type { SavedSong } from '@/core/project/library';
import './SongList.css';

interface SongListProps {
  songs: SavedSong[];
  label: string;
  heading?: 'h2' | 'h3';
}

export function SongList({ songs, label, heading }: SongListProps) {
  return (
    <ul className="song-list" aria-label={label}>
      {songs.map((song) => (
        <SongRow key={song.id} song={song} heading={heading} />
      ))}
    </ul>
  );
}
