import type { Volumes } from '@/core/audio/sound';
import type { Stereo } from '@/core/audio/types';
import type { BeatGrid, Difficulty, Score, SungNote } from '@/core/score/types';
import type { ScoreHistory } from './history';

export type Accompaniment = 'none' | 'original' | 'backing' | 'backing-metronome' | 'metronome';

export interface PracticeSettings {
  difficulty: Difficulty;
  accompaniment: Accompaniment;
  /** Rearrange the recordings to match repeats, jumps and pauses in the score. */
  followScore?: boolean;
  /** How fast it plays: 1 is the speed of the song, and the default. */
  speed?: number;
  /** Whether the beat being played is marked in the score. It is, unless this is false. */
  beatMarker?: boolean;
  /** How loud each sound is, where that was changed. */
  volumes?: Partial<Volumes>;
  /** How warm (below 0) or bright (above 0) the violin sounds. 0 is the default. */
  tone?: number;
  /** Playback position in seconds, at the speed of the song. */
  position: number;
}

/** Recordings as they are kept: each is WAV, or Ogg Opus once compressed. */
export interface Recordings {
  original?: ArrayBuffer;
  backing?: ArrayBuffer;
}

export interface Project {
  /** Its place in this browser's library, and in page addresses. */
  id: string;
  title: string;
  fileName: string;
  duration: number;
  /** What was sung, for songs from recordings. Empty for songs from sheet music. */
  melody: SungNote[];
  grid: BeatGrid;
  /** The violin part as written, for songs from sheet music. The others are made from the melody. */
  sheet?: Score;
  /** The recording. Songs from sheet music have none. */
  original?: Stereo;
  /** The accompaniment: from the recording, or the piano part of sheet music. Missing when there is none. */
  backing?: Stereo;
  /** The same recordings as they came compressed in a file, so they are kept as they are. */
  compressed?: Recordings;
  settings: PracticeSettings;
  /** Changes to the score. Each difficulty has its own notes, so each keeps its own changes. */
  edits?: Partial<Record<Difficulty, ScoreHistory>>;
}
