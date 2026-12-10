import type { OpenProject } from '@/core/project/projectStore';
import type { Project } from '@/core/project/types';
import { toMusicXml } from '@/core/score/musicxml';
import { leavesRecording, perform } from '@/core/score/performance';
import { makeScore } from '@/core/score/score';
import type { Score } from '@/core/score/types';

/** Eight bars of quarter notes at 120 beats a minute. */
export const sampleProject = (over: Partial<Project> = {}): Project => ({
  id: 'winter',
  title: 'Winter Song',
  fileName: 'Winter Song.mp3',
  duration: 16,
  melody: Array.from({ length: 32 }, (_, i) => ({ start: i / 2, end: i / 2 + 0.49, midi: 67 + [0, 2, 4, 5][i % 4] })),
  grid: { beats: Array.from({ length: 40 }, (_, i) => i / 2), beatsPerBar: 4, bpm: 120 },
  original: { left: new Float32Array(8).fill(0.5), right: new Float32Array(8).fill(0.5) },
  backing: { left: new Float32Array(8).fill(0.25), right: new Float32Array(8).fill(0.25) },
  settings: { difficulty: 'Beginner', accompaniment: 'backing-metronome', position: 0 },
  ...over,
});

/** The sample song as if it had been read from sheet music, with or without a piano part. */
export function sheetProject({ piano = true }: { piano?: boolean } = {}, over: Partial<Project> = {}): Project {
  const song = sampleProject();
  return {
    ...song,
    fileName: 'Winter Song.musicxml',
    melody: [],
    sheet: makeScore(song.melody, song.grid, 'Beginner'),
    // Both are set, so that spreading this over the sample song leaves out its recordings.
    original: undefined,
    backing: piano ? song.backing : undefined,
    settings: { ...song.settings, accompaniment: piano ? 'backing-metronome' : 'metronome' },
    ...over,
  };
}

export function sampleOpen(over: Partial<Project> = {}, project = sampleProject(over)): OpenProject {
  const score = project.sheet ?? makeScore(project.melody, project.grid, project.settings.difficulty);
  const musicXml = toMusicXml(score, project.title, 'Violin');
  const performance = perform(score, project.grid, project.duration, Boolean(project.settings.followScore));
  const { original, backing } = project;
  return {
    project,
    score,
    musicXml,
    performance,
    tracks: { original, backing },
    fromSheet: Boolean(project.sheet),
    leavesRecording: leavesRecording(score),
    changes: 0,
    canUndo: false,
    canRedo: false,
  };
}

/** An open song whose recordings say when they are read, as reading one makes a copy of it once the score has cuts. */
export function countingOpen(over: Partial<Project> = {}) {
  const open = sampleOpen(over);
  const read: string[] = [];
  const { original, backing } = open.project;
  return {
    read,
    open: {
      ...open,
      tracks: {
        get original() {
          read.push('original');
          return original;
        },
        get backing() {
          read.push('backing');
          return backing;
        },
      },
    },
  };
}

/** An empty score: two bars of 4/4, then two of 3/8. */
export const mixedMeters = (over: Partial<Score> = {}): Score => ({
  notes: [],
  meters: [
    { measure: 0, beats: 4, beatType: 4 },
    { measure: 2, beats: 3, beatType: 8 },
  ],
  key: { tonic: 0, minor: false, fifths: 0, scale: [0, 2, 4, 5, 7, 9, 11] },
  bpm: 120,
  measures: 4,
  ...over,
});

/**
 * The sample song with a triplet of eighths on beat 3 of measure 2, the last of them with an acciaccatura, as in
 * the F9 screen.
 */
export function withTriplet(open = sampleOpen()): OpenProject {
  const { score } = open;
  const start = 3840 + 1920;
  const triplet = [72, 74, 76].map((midi, i) => ({
    start: start + i * 320,
    length: 320,
    midi,
    ...(i === 2 && { graces: [{ midi: 77, slash: true }] }),
  }));
  const notes = [...score.notes.filter((n) => n.start < start || n.start >= start + 960), ...triplet].sort(
    (a, b) => a.start - b.start,
  );
  return { ...open, score: { ...score, notes, tuplets: [{ start, end: start + 960, actual: 3, normal: 2 }] } };
}
