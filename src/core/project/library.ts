import { SAMPLE_RATE, type Stereo } from '@/core/audio/types';
import { decodeOwnWav, encodeWav } from '@/core/audio/wav';
import { withOwnAccompaniment } from './accompaniment';
import { changeCount } from './history';
import { inTicks } from './inTicks';
import type { Project } from './types';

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
}

type Details = Omit<Project, 'original' | 'backing'> & { changedAt: number; bytes: number };
/** Songs saved since scores count in ticks have `ticks`. */
type Saved = Details & { ticks?: true };
/** Songs from sheet music have no original, and a backing only when there is a piano part. */
interface Audio {
  original?: ArrayBuffer;
  backing?: ArrayBuffer;
}

const DETAILS = 'songs';
const AUDIO = 'audio';

/**
 * IndexedDB, because localStorage holds about 5 MB and a song's audio is often 70 MB.
 * Audio never changes, so it is kept apart and written once; details are written after every change.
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

    open: (id) =>
      transact('readonly', async (details, audio) => {
        const [song, sound] = await Promise.all([
          result<Saved | undefined>(details.get(id)),
          result<Audio | undefined>(audio.get(id)),
        ]);
        if (!song || !sound) return undefined;
        // Songs saved before scores counted in ticks count in sixteenths. They are saved in ticks on their next change.
        const { changedAt: _, bytes: __, ticks: ___, ...project } = (song.ticks ? song : inTicks(song)) as Saved;
        return withOwnAccompaniment({
          ...project,
          ...(sound.original && { original: fromWav(sound.original) }),
          ...(sound.backing && { backing: fromWav(sound.backing) }),
        });
      }),

    save: ({ original, backing, ...project }) =>
      transact('readwrite', async (details, audio) => {
        const bytes = wavBytes(original) + wavBytes(backing);
        details.put({ ...project, changedAt: Date.now(), bytes, ticks: true } satisfies Saved);
        if (await result(audio.getKey(project.id))) return;
        const sound: Audio = {
          ...(original && { original: toWav(original) }),
          ...(backing && { backing: toWav(backing) }),
        };
        await result(audio.put(sound, project.id));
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
        await Promise.all([result(details.delete(id)), result(audio.delete(id))]);
      }),
  };
}

const result = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const toWav = ({ left, right }: Stereo) => encodeWav(left, right, SAMPLE_RATE);
const fromWav = (wav: ArrayBuffer) => decodeOwnWav(new Uint8Array(wav));
const wavBytes = (recording?: Stereo) => (recording ? 44 + recording.left.length * 4 : 0);
