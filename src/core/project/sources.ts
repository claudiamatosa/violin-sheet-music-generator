import { withoutExtension } from '@/core/audio/formats';
import { EngineError } from '@/core/engine/types';
import type { Credit, Song } from '@/core/songs/types';

/** Somewhere a song can be read from, and read again after a failure. */
export interface Source {
  title: string;
  fileName: string;
  credit?: Credit;
  load: (signal: AbortSignal) => Promise<ArrayBuffer>;
}

export const fromFile = (file: File): Source => ({
  title: withoutExtension(file.name),
  fileName: file.name,
  load: () => file.arrayBuffer(),
});

export const fromSong = ({ title, artist, licence, licenceUrl, sourceUrl, audioUrl }: Song): Source => ({
  title,
  fileName: `${title}.mp3`,
  credit: { artist, licence, licenceUrl, sourceUrl },
  load: async (signal) => {
    try {
      const response = await fetch(audioUrl, { signal });
      if (!response.ok) throw new Error(`Status ${response.status}`);
      return await response.arrayBuffer();
    } catch (error) {
      throw new EngineError('song-download', String(error));
    }
  },
});
