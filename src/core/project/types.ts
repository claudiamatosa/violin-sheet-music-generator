import type { Stereo } from '@/core/audio/types';
import type { BeatGrid, Difficulty, SungNote } from '@/core/score/types';

export type Accompaniment = 'none' | 'backing' | 'backing-metronome' | 'metronome';

export interface PracticeSettings {
  difficulty: Difficulty;
  accompaniment: Accompaniment;
  /** Playback position in seconds. */
  position: number;
}

export interface Project {
  title: string;
  fileName: string;
  duration: number;
  melody: SungNote[];
  grid: BeatGrid;
  original: Stereo;
  backing: Stereo;
  settings: PracticeSettings;
}
