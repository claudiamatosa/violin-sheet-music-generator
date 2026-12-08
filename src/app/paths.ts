export const PATHS = {
  import: '/',
  processing: '/processing',
  songs: '/songs',
  review: '/songs/:id/review',
  edit: '/songs/:id/edit',
  practice: '/songs/:id/practice',
} as const;

export type SongPage = 'review' | 'edit' | 'practice';

/** Each song's pages carry its ID, so refreshing or returning later opens the same song. */
export const songPath = (id: string, page: SongPage) => PATHS[page].replace(':id', encodeURIComponent(id));
