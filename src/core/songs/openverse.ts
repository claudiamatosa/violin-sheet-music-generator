import type { Song } from './types';

const API = 'https://api.openverse.org/v1/audio/';
/** These allow new arrangements to be shared. NoDerivatives licences do not. */
const LICENCES = ['by', 'by-sa', 'cc0'];
export const MAX_SECONDS = 10 * 60;

interface OpenverseTrack {
  id: string;
  title: string;
  creator: string | null;
  duration: number | null;
  license: string;
  license_url: string;
  url: string;
  foreign_landing_url: string;
  tags: { name: string }[] | null;
}

export async function searchSongs(query: string, page = 1, signal?: AbortSignal) {
  const params = new URLSearchParams({
    q: `${query} vocal`,
    source: 'jamendo',
    license: LICENCES.join(','),
    page_size: '20',
    page: String(page),
  });
  const response = await fetch(`${API}?${params}`, { signal });
  if (!response.ok) throw new Error(`Openverse answered ${response.status}`);
  const body: { results: OpenverseTrack[]; page_count: number } = await response.json();
  return { songs: body.results.filter(isUsable).map(toSong), hasMore: page < body.page_count };
}

function isUsable(track: OpenverseTrack) {
  return (
    LICENCES.includes(track.license) &&
    (track.tags ?? []).some((tag) => tag.name === 'vocal') &&
    (track.duration ?? 0) <= MAX_SECONDS * 1000
  );
}

function toSong(track: OpenverseTrack): Song {
  return {
    id: track.id,
    title: track.title,
    artist: track.creator ?? '',
    seconds: Math.round((track.duration ?? 0) / 1000),
    licence: track.license === 'cc0' ? 'CC0' : `CC ${track.license.toUpperCase()}`,
    licenceUrl: track.license_url,
    audioUrl: track.url,
    sourceUrl: track.foreign_landing_url,
  };
}
