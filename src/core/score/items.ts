import type { Score, ScoreItem, WrittenNote } from './types';

/** Lengths one note or rest can be written as, in sixteenths. */
export const VALUES: [length: number, type: string, dotted: boolean][] = [
  [16, 'whole', false],
  [12, 'half', true],
  [8, 'half', false],
  [6, 'quarter', true],
  [4, 'quarter', false],
  [3, 'eighth', true],
  [2, 'eighth', false],
  [1, '16th', false],
];

export const isNote = (item: ScoreItem): item is WrittenNote => 'midi' in item;

export const endOf = ({ start, length }: { start: number; length: number }) => start + length;

export const barLengthOf = ({ beatsPerBar }: Pick<Score, 'beatsPerBar'>) => beatsPerBar * 4;

/** Breaks a stretch at bar lines, and wherever needed to keep the beats easy to see. */
export function split(start: number, end: number, barLength: number) {
  const pieces: { start: number; length: number }[] = [];
  for (let at = start; at < end; ) {
    const left = Math.min(end - at, barLength - (at % barLength));
    const toBeat = (4 - (at % 4)) % 4;
    const [length] = VALUES.find(
      ([value]) => value <= left && (toBeat === 0 || value <= toBeat || (at % 2 === 0 && value === 4)),
    )!;
    pieces.push({ start: at, length });
    at += length;
  }
  return pieces;
}

/** Everything written in the score, in order and without gaps. */
export function itemsOf(score: Score): ScoreItem[] {
  const barLength = barLengthOf(score);
  const items: ScoreItem[] = [];
  let position = 0;
  for (const item of [...score.notes, ...(score.rests ?? [])].sort((a, b) => a.start - b.start)) {
    items.push(...split(position, item.start, barLength), item);
    position = endOf(item);
  }
  return [...items, ...split(position, Math.max(1, score.measures) * barLength, barLength)];
}

export const itemAt = (score: Score, position: number) =>
  itemsOf(score).find((item) => item.start <= position && position < endOf(item));

/** Joins tied notes, so they sound as one. */
export function soundingNotes(notes: WrittenNote[]): WrittenNote[] {
  const sounding: WrittenNote[] = [];
  for (const note of notes) {
    const last = sounding.at(-1);
    if (last?.tied) Object.assign(last, { length: endOf(note) - last.start, tied: note.tied });
    else sounding.push({ ...note });
  }
  return sounding;
}
