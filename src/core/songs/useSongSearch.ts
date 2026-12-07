import { useRef, useState } from 'react';
import { searchSongs } from './openverse';
import type { Song } from './types';

interface Results {
  query: string;
  songs: Song[];
  page: number;
  hasMore: boolean;
  status: 'searching' | 'ready' | 'unavailable';
}

/** Only the latest search counts; starting another, or clearing, cancels the one before. */
export function useSongSearch() {
  const [results, setResults] = useState<Results>();
  const latest = useRef<AbortController>(null);

  const find = async (query: string, page = 1) => {
    latest.current?.abort();
    const request = new AbortController();
    latest.current = request;
    const earlier = page > 1 ? (results?.songs ?? []) : [];
    setResults({ query, page, songs: earlier, hasMore: false, status: 'searching' });
    try {
      const found = await searchSongs(query, page, request.signal);
      const known = new Set(earlier.map((s) => s.id));
      const songs = [...earlier, ...found.songs.filter((s) => !known.has(s.id))];
      setResults({ query, page, songs, hasMore: found.hasMore, status: 'ready' });
    } catch {
      if (!request.signal.aborted) setResults({ query, page, songs: earlier, hasMore: false, status: 'unavailable' });
    }
  };

  const clear = () => {
    latest.current?.abort();
    setResults(undefined);
  };

  return { results, find, clear };
}
