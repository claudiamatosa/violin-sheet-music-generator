import type { Song } from './types';

const jamendo = (track: number, title: string, artist: string, seconds: number, version: string): Song => ({
  id: `jamendo-${track}`,
  title,
  artist,
  seconds,
  licence: 'CC BY-SA',
  licenceUrl: `https://creativecommons.org/licenses/by-sa/${version}/`,
  audioUrl: `https://prod-1.storage.jamendo.com/?trackid=${track}&format=mp32`,
  sourceUrl: `https://www.jamendo.com/track/${track}`,
});

/** Songs that have been through the app. Add one only after checking its beat and melody. */
export const SUGGESTED_SONGS: Song[] = [
  jamendo(1169061, 'I Have To Tell You', 'Teresa', 217, '2.0'),
  jamendo(11216, 'Beautiful Girl', 'Babypaul', 204, '2.5'),
  jamendo(410340, 'hunter', 'Impossible songs', 189, '3.0'),
  jamendo(1314487, 'Every Heart', 'The Big East', 281, '3.0'),
];
