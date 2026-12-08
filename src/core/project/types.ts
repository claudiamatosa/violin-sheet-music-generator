import type { Stereo } from '@/core/audio/types';
import type { BeatGrid, Difficulty, SungNote } from '@/core/score/types';
import type { ScoreHistory } from './history';

export type Accompaniment = 'none' | 'original' | 'backing' | 'backing-metronome' | 'metronome';

export interface PracticeSettings {
  difficulty: Difficulty;
  accompaniment: Accompaniment;
  /** Rearrange the recordings to match repeats, jumps and pauses in the score. */
  followScore?: boolean;
  /** Playback position in seconds. */
  position: number;
}

export interface Project {
  /** Its place in this browser's library, and in page addresses. */
  id: string;
  title: string;
  fileName: string;
  duration: number;
  melody: SungNote[];
  grid: BeatGrid;
  original: Stereo;
  backing: Stereo;
  settings: PracticeSettings;
  /** Changes to the score. Each difficulty has its own notes, so each keeps its own changes. */
  edits?: Partial<Record<Difficulty, ScoreHistory>>;
}
