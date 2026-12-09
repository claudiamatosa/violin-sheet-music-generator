import { barStart, totalLength } from './bars';
import { endOf, itemsOf, soundingNotes } from './items';
import { playOrder } from './playOrder';
import { secondsAt, tickAt } from './rhythm';
import { SIXTEENTH, TICKS_PER_QUARTER } from './ticks';
import type { BeatGrid, Score } from './types';

/** A note as it sounds, in seconds. */
export interface TimedNote {
  start: number;
  end: number;
  midi: number;
}

export interface Click {
  time: number;
  strong: boolean;
}

/** A stretch of the recording, and when it is heard. All in seconds. */
export interface Cut {
  from: number;
  to: number;
  at: number;
}

/** A score in the order and time it is played, ready for the violin, the clicks and the recordings. */
export interface Performance {
  notes: TimedNote[];
  clicks: Click[];
  cuts: Cut[];
  duration: number;
  /** The written position, in sixteenths, heard at a time. */
  writtenAt: (seconds: number) => number;
  /** When a written position is first heard. */
  timeOf: (position: number) => number;
}

/** A hold lasts as long again, up to two beats. A break is one beat of silence. */
const LONGEST_HOLD = 8 * SIXTEENTH;
const BREAK = 4 * SIXTEENTH;

interface Part extends Cut {
  /** Written positions. A pause stays where it is. */
  start: number;
  end: number;
}

interface Pause {
  at: number;
  hold: number;
  silence: number;
}

/** Whether playing the score as written would leave the recording behind. */
export const leavesRecording = (score: Score) =>
  pausesOf(score).length > 0 || playOrder(score).some((measure, i) => measure !== i);

/** Plays the recording's way, straight through, unless the recording should follow the score. */
export function perform(score: Score, grid: BeatGrid, duration: number, followScore: boolean): Performance {
  const { parts, pauses, length } =
    followScore && leavesRecording(score)
      ? arrange(score, grid, duration)
      : { parts: [whole(grid, duration)], pauses: [], length: duration };

  const notes: TimedNote[] = [];
  const clicks: Click[] = [];
  const sounding = soundingNotes(score.notes);
  for (const part of parts) {
    const time = (position: number) => part.at + secondsAt(grid, position) - part.from;
    for (const note of sounding) {
      const end = endOf(note);
      if (end <= part.start || note.start >= part.end) continue;
      const held = end === part.end ? (pauses.find((p) => p.at === end)?.hold ?? 0) : 0;
      notes.push({
        start: time(Math.max(note.start, part.start)),
        end: time(Math.min(end, part.end)) + held,
        midi: note.midi,
      });
    }
    grid.beats.forEach((second, beat) => {
      if (second >= part.from && second < part.to)
        clicks.push({ time: part.at + second - part.from, strong: beat % grid.beatsPerBar === 0 });
    });
  }

  return {
    notes,
    clicks,
    cuts: parts.map(({ from, to, at }) => ({ from, to, at })),
    duration: length,
    writtenAt: (seconds) => {
      const part = parts.findLast((p) => p.at <= seconds) ?? parts[0];
      const position = tickAt(grid, part.from + seconds - part.at);
      // During a pause, stay on the note being held.
      return Math.min(position, part.end - 0.01);
    },
    timeOf: (position) => {
      const part = parts.find((p) => p.start <= position && position < p.end) ?? parts[0];
      return Math.max(0, part.at + secondsAt(grid, position) - part.from);
    },
  };
}

const whole = (grid: BeatGrid, duration: number): Part => ({
  from: 0,
  to: duration,
  at: 0,
  start: tickAt(grid, 0),
  end: Infinity,
});

function pausesOf(score: Score) {
  return itemsOf(score).flatMap((item) => {
    const hold = item.marks?.includes('hold') ? Math.min(LONGEST_HOLD, item.length) : 0;
    const silence = item.marks?.includes('break') ? BREAK : 0;
    return hold || silence ? [{ at: endOf(item), hold, silence }] : [];
  });
}

/** Lays stretches of the recording end to end, cutting at every jump and pause. */
function arrange(score: Score, grid: BeatGrid, duration: number) {
  const beat = 60 / grid.bpm / TICKS_PER_QUARTER;
  const pauses: Pause[] = pausesOf(score).map((p) => ({ at: p.at, hold: p.hold * beat, silence: p.silence * beat }));
  const order = playOrder(score);
  const parts: Part[] = [];
  let length = 0;
  const add = (start: number, end: number, from: number, to: number) => {
    if (to <= from) return;
    parts.push({ start, end, from, to, at: length });
    length += to - from;
  };

  // Anything before the first measure is still heard once.
  if (order[0] === 0) add(tickAt(grid, 0), 0, 0, Math.max(0, secondsAt(grid, 0)));
  for (let i = 0; i < order.length; ) {
    let last = i;
    while (order[last + 1] === order[last] + 1) last++;
    const end = barStart(score, order[last] + 1);
    let start = barStart(score, order[i]);
    for (const pause of [...pauses.filter((p) => p.at > start && p.at <= end), undefined]) {
      const stop = pause?.at ?? end;
      add(start, stop, Math.max(0, secondsAt(grid, start)), Math.min(duration, secondsAt(grid, stop)));
      if (pause) length += pause.hold + pause.silence;
      start = stop;
    }
    i = last + 1;
  }
  // The recording may ring on after the last measure.
  const finish = totalLength(score);
  if (order.at(-1) === score.measures - 1) add(finish, Infinity, secondsAt(grid, finish), duration);
  return { parts, pauses, length };
}
