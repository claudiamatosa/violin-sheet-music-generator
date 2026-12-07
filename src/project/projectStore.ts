import { createContext, use } from 'react';
import { useOutletContext } from 'react-router';
import type { FailureReason, LogEntry, Progress } from '@/processing/engine/types';
import type { Score } from '@/score/types';
import type { Source } from './sources';
import type { PracticeSettings, Project } from './types';

export interface Job {
  source: Source;
  progress: Progress;
  log: LogEntry[];
  /** Length of the song, once it has been read. */
  seconds?: number;
}

export interface Problem {
  reason: FailureReason;
  retry?: Source;
}

export interface OpenProject {
  project: Project;
  score: Score;
  musicXml: string;
  openedFromFile: boolean;
}

export interface ProjectStore {
  job?: Job;
  problem?: Problem;
  open?: OpenProject;
  process: (source: Source) => Promise<void>;
  openFile: (file: File) => Promise<void>;
  changeSettings: (settings: Partial<PracticeSettings>) => void;
  save: (position?: number) => void;
  discard: () => void;
}

export const ProjectContext = createContext<ProjectStore | undefined>(undefined);

export function useProjectStore() {
  const store = use(ProjectContext);
  if (!store) throw new Error('useProjectStore needs a ProjectProvider');
  return store;
}

/** The open song, on pages inside RequireProject. */
export const useOpenProject = () => useOutletContext<OpenProject>();
