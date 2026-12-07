import type { Stereo } from '@/audio/types';
import type { BeatGrid, Difficulty, SungNote } from '@/score/types';
import type { Credit } from '@/import/songs/types';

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
  credit?: Credit;
  melody: SungNote[];
  grid: BeatGrid;
  original: Stereo;
  backing: Stereo;
  settings: PracticeSettings;
}
