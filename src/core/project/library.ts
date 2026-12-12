import { decodeSound } from '@/core/audio/opus';
import { SAMPLE_RATE, type Stereo } from '@/core/audio/types';
import { encodeWav } from '@/core/audio/wav';
import { withOwnAccompaniment } from './accompaniment';
import { changeCount } from './history';
import { inTicks } from './inTicks';
import type { Project, Recordings } from './types';

export interface SavedSong {
  id: string;
  title: string;
  /** In seconds. */
  duration: number;
  changes: number;
  /** In milliseconds since 1970. */
  changedAt: number;
  /** Space the audio takes. Everything else is tiny. */
  bytes: number;
}

/** Songs kept between visits. */
export interface Library {
  /** Latest first. */
  list: () => Promise<SavedSong[]>;
  open: (id: string) => Promise<Project | undefined>;
  save: (project: Project) => Promise<void>;
  rename: (id: string, title: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  /** The recordings as they are kept. */
  sounds: (id: string) => Promise<Recordings | undefined>;
  /** Puts compressed recordings in the place of WAV. Says whether it did: not when the song has gone, for one. */
  shrink: (id: string, compressed: Recordings) => Promise<boolean>;
}

type Details = Omit<Project, 'original' | 'backing' | 'compressed'> & { changedAt: number; bytes: number };
/** Songs saved since scores count in ticks have `ticks`. */
type Saved = Details & { ticks?: true };
/**
 * Songs from sheet music have no original, and a backing only when there is a piano part. Compressed recordings are in
 * a place of their own: a tab with an older version of the app would play them as loud noise.
 */
interface Audio extends Recordings {
  opus?: Recordings;
}
const KINDS = ['original', 'backing'] as const;

const recordingsOf = ({ original, backing, opus }: Audio): Recordings => ({
  ...((opus?.original ?? original) && { original: opus?.original ?? original }),
  ...((opus?.backing ?? backing) && { backing: opus?.backing ?? backing }),
});
const sizeOf = (audio: Audio) => {
  const { original, backing } = recordingsOf(audio);
  return (original?.byteLength ?? 0) + (backing?.byteLength ?? 0);
};

/** Chrome takes at most 133 MB in one value, which the two recordings of a song of seven minutes pass together. */
const LARGEST_VALUE = 100_000_000;
const backingKey = (id: string) => `${id}/backing`;

/** The recordings of a song, wherever they are. */
async function readAudio(audio: IDBObjectStore, id: string): Promise<Audio | undefined> {
  const [sound, apart] = await Promise.all([
    result<Audio | undefined>(audio.get(id)),
    result<Audio | undefined>(audio.get(backingKey(id))),
  ]);
  return sound && { ...sound, ...apart, opus: { ...sound.opus, ...apart?.opus } };
}

/** Both recordings are in one value, as always, unless they are too large. Then the backing gets its own. */
async function writeAudio(audio: IDBObjectStore, id: string, sound: Audio) {
  if (sizeOf(sound) <= LARGEST_VALUE) {
    await Promise.all([result(audio.put(sound, id)), result(audio.delete(backingKey(id)))]);
    return;
  }
  const only = (kind: (typeof KINDS)[number]): Audio => ({
    ...(sound[kind] && { [kind]: sound[kind] }),
    ...(sound.opus?.[kind] && { opus: { [kind]: sound.opus[kind] } }),
  });
  await Promise.all([result(audio.put(only('original'), id)), result(audio.put(only('backing'), backingKey(id)))]);
}

const DETAILS = 'songs';
const AUDIO = 'audio';

/**
 * IndexedDB, because localStorage holds about 5 MB and the audio of a new song is often 70 MB.
 * Audio is kept apart and written twice at most, as WAV and then compressed; details are written after every change.
 */
export function browserLibrary(): Library {
  let database: Promise<IDBDatabase> | undefined;
  const connect = () => {
    database ??= new Promise<IDBDatabase>((resolve, reject) => {
      // The app's first name. Another one here would lose everyone's songs.
      const request = indexedDB.open('counterpart', 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(DETAILS, { keyPath: 'id' });
        request.result.createObjectStore(AUDIO);
      };
      request.onsuccess = () => {
        // Closing lets another tab update the database; the next use connects again.
        request.result.onversionchange = () => {
          request.result.close();
          database = undefined;
        };
        resolve(request.result);
      };
      request.onerror = () => reject(request.error);
    }).catch((error) => {
      database = undefined;
      throw error;
    });
    return database;
  };

  /** Runs `work` as one step that either happens completely or not at all. */
  const transact = async <T>(
    mode: IDBTransactionMode,
    work: (details: IDBObjectStore, audio: IDBObjectStore) => Promise<T>,
  ): Promise<T> => {
    const transaction = (await connect()).transaction([DETAILS, AUDIO], mode);
    const finished = new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
    });
    finished.catch(() => {});
    try {
      const result = await work(transaction.objectStore(DETAILS), transaction.objectStore(AUDIO));
      await finished;
      return result;
    } catch (error) {
      try {
        transaction.abort();
      } catch {
        // It had already stopped by itself.
      }
      throw error ?? transaction.error;
    }
  };

  return {
    list: () =>
      transact('readonly', async (details) => {
        const songs = await result<Details[]>(details.getAll());
        return songs
          .map(({ id, title, duration, edits, changedAt, bytes }) => ({
            id,
            title,
            duration,
            changes: Object.values(edits ?? {}).reduce((sum, history) => sum + changeCount(history), 0),
            changedAt,
            bytes,
          }))
          .sort((a, b) => b.changedAt - a.changedAt);
      }),

    open: async (id) => {
      const [song, sound] = await transact('readonly', (details, audio) =>
        Promise.all([result<Saved | undefined>(details.get(id)), readAudio(audio, id)]),
      );
      if (!song || !sound) return undefined;
      const kept = recordingsOf(sound);
      const original = kept.original && (await decodeSound(new Uint8Array(kept.original)));
      const backing = kept.backing && (await decodeSound(new Uint8Array(kept.backing)));
      // Songs saved before scores counted in ticks count in sixteenths. They are saved in ticks on their next change.
      const { changedAt: _, bytes: __, ticks: ___, ...project } = (song.ticks ? song : inTicks(song)) as Saved;
      return withOwnAccompaniment({
        ...project,
        ...(original && { original }),
        ...(backing && { backing }),
      });
    },

    save: ({ original, backing, compressed, ...project }) =>
      transact('readwrite', async (details, audio) => {
        const put = (bytes: number) =>
          details.put({ ...project, changedAt: Date.now(), bytes, ticks: true } satisfies Saved);
        if (await result(audio.getKey(project.id))) {
          const before = await result<Details | undefined>(details.get(project.id));
          return void (await result(put(before?.bytes ?? 0)));
        }
        const sound: Audio = {
          ...(original && !compressed?.original && { original: toWav(original) }),
          ...(backing && !compressed?.backing && { backing: toWav(backing) }),
          ...(compressed && { opus: compressed }),
        };
        put(sizeOf(sound));
        await writeAudio(audio, project.id, sound);
        // Asks the browser not to clear songs by itself when space runs low.
        void navigator.storage?.persist?.().catch(() => {});
      }),

    rename: (id, title) =>
      transact('readwrite', async (details) => {
        const song = await result<Details | undefined>(details.get(id));
        if (song) await result(details.put({ ...song, title }));
      }),

    remove: (id) =>
      transact('readwrite', async (details, audio) => {
        await Promise.all([result(details.delete(id)), result(audio.delete(id)), result(audio.delete(backingKey(id)))]);
      }),

    sounds: async (id) => {
      const sound = await transact('readonly', (_, audio) => readAudio(audio, id));
      return sound && recordingsOf(sound);
    },

    shrink: (id, compressed) =>
      transact('readwrite', async (details, audio) => {
        const [song, sound] = await Promise.all([result<Details | undefined>(details.get(id)), readAudio(audio, id)]);
        if (!song || !sound) return false;
        const next: Audio = { ...sound, opus: { ...sound.opus } };
        let isChanged = false;
        for (const kind of KINDS) {
          if (!compressed[kind] || !next[kind]) continue;
          next.opus![kind] = compressed[kind];
          delete next[kind];
          isChanged = true;
        }
        if (!isChanged) return false;
        await writeAudio(audio, id, next);
        await result(details.put({ ...song, bytes: sizeOf(next) }));
        return true;
      }),
  };
}

const result = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const toWav = ({ left, right }: Stereo) => encodeWav(left, right, SAMPLE_RATE);
