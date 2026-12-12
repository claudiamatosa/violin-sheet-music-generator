import { useEffect, useMemo, useRef, useState } from 'react';
import { lazyTrack, type Playable } from '@/core/audio/player';
import { renderMetronome, renderViolin } from '@/core/audio/render';
import { toneStrength, VOLUMES } from '@/core/audio/sound';
import { SAMPLE_RATE, type Stereo } from '@/core/audio/types';
import { usePlayback } from '@/core/audio/usePlayback';
import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import { barStart, clickLength, measureAt, meterAt } from '@/core/score/bars';
import { type Section, sectionTimes } from '@/core/score/section';
import { useT } from '@/i18n/useT';
import { useSettled } from './useSettled';

/** Enough for a practice violin and clicks, at half the memory. */
const PRACTICE_RATE = SAMPLE_RATE / 2;
/** How often the place is remembered while playing, in seconds. */
const REMEMBER_EVERY = 2;

/** How long a new speed has to stay the same before the sound is made again, in milliseconds. */
const SETTLES_AFTER = 250;
/** Measures in a section before anyone changes it. */
const SECTION = 4;
/** A little after a note starts, in seconds, so that rounding can't land on the note before. */
const JUST_AFTER = 0.001;

export interface Repeat {
  kind: 'off' | 'whole' | 'section';
  section: Section;
  choose: (kind: Repeat['kind']) => void;
  changeSection: (section: Section) => void;
}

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
  const { accompaniment, position: savedPosition, speed: chosenSpeed = 1, tone = 0 } = project.settings;
  const volumes = { ...VOLUMES, ...project.settings.volumes };
  const speed = useSettled(chosenSpeed, SETTLES_AFTER);
  const [kind, setKind] = useState<Repeat['kind']>('off');
  const [chosenSection, setSection] = useState<Section>({ first: 0, last: 0 });
  // Another score can have fewer measures.
  const section = {
    first: Math.min(chosenSection.first, score.measures - 1),
    last: Math.min(chosenSection.last, score.measures - 1),
  };
  const isSection = kind === 'section';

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
    (): Record<string, Playable> => ({
      violin: (speed) => {
        const timed = notes.map((note) => ({ ...note, start: note.start / speed, end: note.end / speed }));
        return { channels: [renderViolin(timed, duration / speed, PRACTICE_RATE)], sampleRate: PRACTICE_RATE };
      },
      metronome: (speed) => {
        const timed = clicks.map((click) => ({ ...click, time: click.time / speed }));
        return { channels: [renderMetronome(timed, duration / speed, PRACTICE_RATE)], sampleRate: PRACTICE_RATE };
      },
      ...recordings,
    }),
    [notes, clicks, duration, recordings],
  );
  const levels = {
    violin: volumes.violin / 100,
    original: accompaniment === 'original' ? volumes.recording / 100 : 0,
    backing: accompaniment.startsWith('backing') ? volumes.recording / 100 : 0,
    metronome: accompaniment.endsWith('metronome') ? volumes.metronome / 100 : 0,
  };
  // A section after the end of the recording can't be heard, so then everything repeats.
  const heard = isSection ? sectionTimes(section, score, performance) : undefined;
  const loop = kind === 'off' ? undefined : (heard ?? { from: 0, to: duration });
  const playback = usePlayback(playable, levels, duration, {
    startAt: Math.min(savedPosition, duration),
    speed,
    loop,
    tones: { violin: toneStrength(tone) },
  });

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
  const repeat: Repeat = {
    kind,
    section,
    choose: (next) => {
      // A first section starts where the music is.
      if (next === 'section' && !isSection && chosenSection.last === 0)
        setSection({ first: measure, last: Math.min(score.measures - 1, measure + SECTION - 1) });
      setKind(next);
    },
    changeSection: setSection,
  };
  const timeAt = (at: number) => Math.min(duration, timeOf(at) + JUST_AFTER);
  return {
    playback,
    written,
    place: placeText,
    repeat,
    /** The written positions being repeated, to mark in the score. */
    marked: heard ? { from: barStart(score, section.first), to: barStart(score, section.last + 1) } : undefined,
    doing: t(
      !playing
        ? 'practice.ready'
        : heard
          ? 'practice.repeating'
          : loop
            ? 'practice.repeatingWhole'
            : 'practice.playing',
      { first: section.first + 1, last: section.last + 1 },
    ),
    playFrom: (at: number) => playback.playFrom(timeAt(at)),
    goTo: (at: number) => playback.seek(timeAt(at)),
  };
}
