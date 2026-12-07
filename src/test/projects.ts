import type { OpenProject } from '@/core/project/projectStore';
import type { Project } from '@/core/project/types';
import { toMusicXml } from '@/core/score/musicxml';
import { makeScore } from '@/core/score/score';

/** Eight bars of quarter notes at 120 beats a minute. */
export const sampleProject = (over: Partial<Project> = {}): Project => ({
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

export const sampleCredit = {
  artist: 'Vitne',
  licence: 'CC BY',
  licenceUrl: 'https://licence.test/',
  sourceUrl: 'https://source.test/',
};

export function sampleOpen(over: Partial<Project> = {}, openedFromFile = false): OpenProject {
  const project = sampleProject(over);
  const score = makeScore(project.melody, project.grid, project.settings.difficulty);
  return { project, score, musicXml: toMusicXml(score, project.title, 'Violin'), openedFromFile };
}
