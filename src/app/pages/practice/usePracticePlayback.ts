import { useMemo } from 'react';
import { renderMetronome, renderViolin } from '@/core/audio/render';
import { SAMPLE_RATE } from '@/core/audio/types';
import { usePlayback } from '@/core/audio/usePlayback';
import { useOpenProject } from '@/core/project/projectStore';
import { sixteenthAt } from '@/core/score/rhythm';

/** Enough for a practice violin and clicks, at half the memory. */
const PRACTICE_RATE = SAMPLE_RATE / 2;

/** Plays the written violin part with the chosen accompaniment, and says where in the score it is. */
export function usePracticePlayback() {
  const { project, score } = useOpenProject();
  const { grid, backing, duration, settings } = project;
  const tracks = useMemo(
    () => ({
      violin: { channels: [renderViolin(score.notes, grid, duration, PRACTICE_RATE)], sampleRate: PRACTICE_RATE },
      metronome: { channels: [renderMetronome(grid, duration, PRACTICE_RATE)], sampleRate: PRACTICE_RATE },
      backing: { channels: [backing.left, backing.right], sampleRate: SAMPLE_RATE },
    }),
    [score, grid, duration, backing],
  );
  const levels = {
    violin: 1,
    backing: settings.accompaniment.startsWith('backing') ? 0.7 : 0,
    metronome: settings.accompaniment.endsWith('metronome') ? 0.8 : 0,
  };
  const playback = usePlayback(tracks, levels, duration, settings.position);

  const written = Math.max(0, sixteenthAt(grid, playback.position));
  const barLength = score.beatsPerBar * 4;
  const measure = Math.min(score.measures, Math.floor(written / barLength) + 1);
  const beat = Math.floor((written % barLength) / 4) + 1;
  return { playback, written, measure, beat };
}
