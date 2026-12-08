import { useEffect, useMemo } from 'react';
import { lazyTrack, type Track } from '@/core/audio/player';
import { renderMetronome, renderViolin } from '@/core/audio/render';
import { SAMPLE_RATE } from '@/core/audio/types';
import { usePlayback } from '@/core/audio/usePlayback';
import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import { barLengthOf, soundingNotes } from '@/core/score/items';
import { sixteenthAt } from '@/core/score/rhythm';
import { useT } from '@/i18n/useT';

/** Enough for a practice violin and clicks, at half the memory. */
const PRACTICE_RATE = SAMPLE_RATE / 2;
/** How often the place is remembered while playing, in seconds. */
const REMEMBER_EVERY = 2;

interface Levels {
  backing?: number;
  metronome?: number;
  original?: number;
}

/** Plays the written violin part with other tracks, says where in the score it is, and remembers the place. */
export function useScorePlayback(levels: Levels) {
  const t = useT();
  const { changeSettings } = useProjectStore();
  const { project, score } = useOpenProject();
  const { grid, backing, original, duration, settings } = project;
  const withOriginal = levels.original !== undefined;
  const others = useMemo(
    () => ({
      metronome: lazyTrack(PRACTICE_RATE, () => [renderMetronome(grid, duration, PRACTICE_RATE)]),
      backing: { channels: [backing.left, backing.right], sampleRate: SAMPLE_RATE },
      original: { channels: [original.left, original.right], sampleRate: SAMPLE_RATE },
    }),
    [grid, duration, backing, original],
  );
  const { notes } = score;
  const tracks = useMemo((): Record<string, Track> => {
    const violin = lazyTrack(PRACTICE_RATE, () => [renderViolin(soundingNotes(notes), grid, duration, PRACTICE_RATE)]);
    const { metronome, backing, original } = others;
    return withOriginal ? { violin, original } : { violin, metronome, backing };
  }, [notes, grid, duration, others, withOriginal]);
  const playback = usePlayback(tracks, { violin: 1, ...levels }, duration, settings.position);

  const { playing, position } = playback;
  const remembered = playing ? Math.floor(position / REMEMBER_EVERY) * REMEMBER_EVERY : position;
  // biome-ignore lint/correctness/useExhaustiveDependencies: only a new place is worth remembering.
  useEffect(() => {
    if (remembered !== settings.position) changeSettings({ position: remembered });
  }, [remembered]);

  const written = Math.max(0, sixteenthAt(grid, position));
  const barLength = barLengthOf(score);
  const place = t('practice.place', {
    measure: Math.min(score.measures, Math.floor(written / barLength) + 1),
    total: score.measures,
    beat: Math.floor((written % barLength) / 4) + 1,
  });
  return { playback, written, place };
}
