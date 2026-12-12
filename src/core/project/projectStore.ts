import { createContext, use } from 'react';
import { useOutletContext } from 'react-router';
import type { Stereo } from '@/core/audio/types';
import type { Speed } from '@/core/engine/hardware';
import type { FailureReason, LogEntry, Progress } from '@/core/engine/types';
import type { Performance } from '@/core/score/performance';
import type { Score } from '@/core/score/types';
import type { SavedSong } from './library';
import type { Source } from './sources';
import type { PracticeSettings, Project } from './types';

export interface Job {
  source: Source;
  progress: Progress;
  log: LogEntry[];
  /** Length of the song, once it has been read. */
  seconds?: number;
  /** Read from a PDF or pictures. */
  sheet?: boolean;
}

export interface Problem {
  reason: FailureReason | 'song-not-found';
  retry?: Source;
  /** From reading a PDF or pictures. */
  sheet?: boolean;
}

/** Whether the open song is safely in this browser. The last two need the user's help. */
export type SaveStatus = 'saved' | 'saving' | 'no-space' | 'blocked';

export interface OpenProject {
  project: Project;
  /** At the chosen difficulty, with any changes. */
  score: Score;
  musicXml: string;
  /** How the score is played back. */
  performance: Performance;
  /** The recordings, arranged like the performance. Songs from sheet music have no original, and may have no backing. */
  tracks: { readonly original?: Stereo; readonly backing?: Stereo };
  /** The song was read from sheet music: no recording, no difficulty levels. */
  fromSheet: boolean;
  /** The score has repeats, jumps or pauses that the recording does not. */
  leavesRecording: boolean;
  /** Changes since the score was generated. */
  changes: number;
  canUndo: boolean;
  canRedo: boolean;
}

export interface ProjectStore {
  job?: Job;
  problem?: Problem;
  open?: OpenProject;
  saving: SaveStatus;
  /** Saved songs, latest first, once they have been read. */
  songs?: SavedSong[];
  process: (source: Source) => Promise<void>;
  /** The file read from pictures that may be hard to read, waiting for the person to decide. */
  hardToRead?: string;
  /** Opens the song read from pictures that may be hard to read. */
  readAnyway: () => void;
  /** How scores can be made here: on the graphics card, only on the processor, or not at all. */
  speed: () => Promise<Speed>;
  openFile: (file: File) => Promise<void>;
  openSong: (id: string) => Promise<void>;
  readSongs: () => Promise<void>;
  renameSong: (id: string, title: string) => Promise<void>;
  deleteSong: (id: string) => Promise<void>;
  changeSettings: (settings: Partial<PracticeSettings>) => void;
  changeScore: (score: Score) => void;
  undo: () => void;
  redo: () => void;
  resetScore: () => void;
  /** Downloads the open song as a .counterpoint file. */
  saveFile: () => void;
}

export const ProjectContext = createContext<ProjectStore | undefined>(undefined);

export function useProjectStore() {
  const store = use(ProjectContext);
  if (!store) throw new Error('useProjectStore needs a ProjectProvider');
  return store;
}

/** The open song, on pages inside RequireProject. */
export const useOpenProject = () => useOutletContext<OpenProject>();
