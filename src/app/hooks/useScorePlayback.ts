import { useEffect, useMemo, useRef } from 'react';
import { lazyTrack, type Track } from '@/core/audio/player';
import { renderMetronome, renderViolin } from '@/core/audio/render';
import { SAMPLE_RATE, type Stereo } from '@/core/audio/types';
import { usePlayback } from '@/core/audio/usePlayback';
import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import { barStart, clickLength, measureAt, meterAt } from '@/core/score/bars';
import { useT } from '@/i18n/useT';

/** Enough for a practice violin and clicks, at half the memory. */
const PRACTICE_RATE = SAMPLE_RATE / 2;
/** How often the place is remembered while playing, in seconds. */
const REMEMBER_EVERY = 2;

const stereoTrack = (recording: () => Stereo) =>
  lazyTrack(SAMPLE_RATE, () => {
    const { left, right } = recording();
    return [left, right];
  });

/** Plays the violin part with the chosen accompaniment, says where in the score it is, and remembers the place. */
export function useScorePlayback() {
  const t = useT();
  const { changeSettings } = useProjectStore();
  const { project, score, performance, tracks } = useOpenProject();
  const { accompaniment, position: savedPosition } = project.settings;

  const { notes, clicks, duration, writtenAt, timeOf } = performance;
  // Songs from sheet music have no original, and no backing without a piano part. Which there are is read from the
  // song: reading a track makes its copy, which waits until it is heard.
  const hasOriginal = Boolean(project.original);
  const hasBacking = Boolean(project.backing);
  const recordings = useMemo(
    () => ({
      ...(hasBacking && { backing: stereoTrack(() => tracks.backing!) }),
      ...(hasOriginal && { original: stereoTrack(() => tracks.original!) }),
    }),
    [tracks, hasOriginal, hasBacking],
  );
  const playable = useMemo(
    (): Record<string, Track> => ({
      violin: lazyTrack(PRACTICE_RATE, () => [renderViolin(notes, duration, PRACTICE_RATE)]),
      metronome: lazyTrack(PRACTICE_RATE, () => [renderMetronome(clicks, duration, PRACTICE_RATE)]),
      ...recordings,
    }),
    [notes, clicks, duration, recordings],
  );
  const levels = {
    violin: 1,
    original: accompaniment === 'original' ? 0.7 : 0,
    backing: accompaniment.startsWith('backing') ? 0.7 : 0,
    metronome: accompaniment.endsWith('metronome') ? 0.8 : 0,
  };
  const playback = usePlayback(playable, levels, duration, Math.min(savedPosition, duration));

  const { playing, position, seek } = playback;
  const written = Math.max(0, writtenAt(position));

  // When the recordings are rearranged, the same place in the score is at another time.
  const place = useRef({ tracks, written });
  useEffect(() => {
    if (place.current.tracks !== tracks) seek(timeOf(place.current.written));
    place.current = { tracks, written };
  });

  const remembered = playing ? Math.floor(position / REMEMBER_EVERY) * REMEMBER_EVERY : position;
  // biome-ignore lint/correctness/useExhaustiveDependencies: only a new place is worth remembering.
  useEffect(() => {
    if (remembered !== savedPosition) changeSettings({ position: remembered });
  }, [remembered]);

  const measure = measureAt(score, written);
  const placeText = t('practice.place', {
    measure: measure + 1,
    total: score.measures,
    beat: Math.floor((written - barStart(score, measure)) / clickLength(meterAt(score, measure))) + 1,
  });
  return { playback, written, place: placeText, playFrom: (at: number) => playback.playFrom(timeOf(at)) };
}
