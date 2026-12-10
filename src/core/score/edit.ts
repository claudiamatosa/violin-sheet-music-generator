import { measureAt, totalLength } from './bars';
import { EDIT_VALUES, endOf, isNote } from './items';
import type {
  Alter,
  Finger,
  Loudness,
  Mark,
  MeasureSign,
  Score,
  ScoreItem,
  Span,
  Tuplet,
  WrittenNote,
  WrittenRest,
} from './types';

/** A changed score. Bars always stay full, so one change can cost other notes some of their time. */
export interface Edit {
  score: Score;
  /** Where the changed note or rest starts now. */
  at: number;
  removed: number;
  shortened: number;
}

/** Choosing one of these replaces the others in its group. */
const OPPOSITES: Mark[][] = [
  ['down-bow', 'up-bow'],
  ['pizz', 'arco'],
  ['breath', 'break'],
];

/** A measure has one closing bar line, one ending and one instruction to jump. */
const ONE_PER_MEASURE: MeasureSign[][] = [
  ['repeat-end', 'double-bar', 'final-bar'],
  ['ending-1', 'ending-2'],
  ['to-coda', 'fine', 'dc', 'ds', 'dc-al-fine', 'dc-al-coda', 'ds-al-fine', 'ds-al-coda'],
];

export const REST_MARKS: ReadonlySet<Mark> = new Set<Mark>(['hold', 'break']);

/** The tuplet a position is in, if any. */
export const tupletAt = ({ tuplets = [] }: Pick<Score, 'tuplets'>, position: number) =>
  tuplets.find((t) => t.start <= position && position < t.end);

/** Notes and rests in a tuplet keep their place and length, so the tuplet still adds up. */
export const isFixed = (score: Score, item: ScoreItem) => Boolean(tupletAt(score, item.start));

/** Writes an item into the score, taking its time from whatever was there. `old` is what it replaces. */
export function place(score: Score, item: ScoreItem, old?: ScoreItem): Edit {
  const total = totalLength(score);
  const fitted = fitTuplet(score, { ...item, start: Math.max(0, Math.min(total - 1, item.start)) }, old);
  const { start } = fitted;
  const placed = { ...fitted, length: Math.min(fitted.length, total - start) };
  const end = endOf(placed);
  // A tuplet is cut into only as a whole: the change takes all of its time, as if it were one note.
  const tuplets = score.tuplets ?? [];
  // Only an item that takes the place of one in the tuplet stays inside it.
  const slots = [...score.notes, ...(score.rests ?? [])];
  const within = tuplets.find(
    (t) =>
      t.start <= start &&
      end <= t.end &&
      ((old && t.start <= old.start && old.start < t.end) ||
        slots.some((other) => other.start === start && other.length === placed.length)),
  );
  const cut = tuplets.filter((t) => t !== within && t.start < end && t.end > start);
  const isCut = (other: ScoreItem) => cut.some((t) => t.start <= other.start && other.start < t.end);
  /** Where notes that slurs may point to have gone. */
  const moved = new Map<number, number>(old && isNote(old) && isNote(placed) ? [[old.start, start]] : []);
  let removed = 0;
  let shortened = 0;

  const makeRoom = <T extends ScoreItem>(other: T): T[] => {
    if (other.start === old?.start) return [];
    if (isCut(other)) {
      removed += Number(isNote(other));
      return [];
    }
    if (endOf(other) <= start || other.start >= end) return [other];
    const note = Number(isNote(other));
    if (other.start >= start && endOf(other) <= end) {
      removed += note;
      return [];
    }
    shortened += note;
    if (other.start < start) return [{ ...other, length: start - other.start }];
    moved.set(other.start, end);
    return [{ ...other, start: end, length: endOf(other) - end }];
  };
  const notes = score.notes.flatMap(makeRoom);
  const rests = (score.rests ?? []).flatMap(makeRoom);
  if (isNote(placed)) notes.push(placed);
  else rests.push(placed);
  const kept = tuplets.filter((t) => !cut.includes(t));
  const { tuplets: _, ...rest } = score;
  return {
    score: { ...rest, notes: tidy(notes, moved), rests: sorted(rests), ...(kept.length > 0 && { tuplets: kept }) },
    at: start,
    removed,
    shortened,
  };
}

/**
 * Inside a tuplet, a new note or rest takes exactly the place of the one it lands on, so the tuplet still adds up. One
 * that comes from outside the tuplet takes all of its time, from its start.
 */
function fitTuplet<T extends ScoreItem>(score: Score, item: T, old?: ScoreItem): T {
  const tuplet = tupletAt(score, item.start);
  if (!tuplet || (old && tupletAt(score, old.start) === tuplet)) return item;
  const slot = [...score.notes, ...(score.rests ?? [])].find(
    (other) => tuplet.start <= other.start && other.start <= item.start && item.start < endOf(other),
  );
  if (!old && slot) return { ...item, start: slot.start, length: slot.length };
  return { ...item, start: tuplet.start };
}

/**
 * Turns a tuplet back into plain notes, each as long as it is drawn: three triplet eighths become three eighths. For a
 * tuplet that was read wrongly. The bar makes room as when a note gets longer.
 */
export function removeTuplet(score: Score, tuplet: Tuplet): Edit {
  const drawn = (ticks: number) => Math.round((ticks * tuplet.actual) / tuplet.normal);
  const inside = (item: ScoreItem) => tuplet.start <= item.start && item.start < tuplet.end;
  const end = Math.min(totalLength(score), tuplet.start + drawn(tuplet.end - tuplet.start));
  // Other tuplets in the time the notes now take go as a whole, as in place.
  const cut = (score.tuplets ?? []).filter((t) => t !== tuplet && t.start < end && t.end > tuplet.end);
  const isCut = (item: ScoreItem) => cut.some((t) => t.start <= item.start && item.start < t.end);
  /** Where notes that slurs may point to have gone. */
  const moved = new Map<number, number>();
  let removed = 0;
  let shortened = 0;

  const rewrite = <T extends ScoreItem>(item: T): T[] => {
    if (inside(item)) {
      const start = tuplet.start + drawn(item.start - tuplet.start);
      if (start >= end) {
        removed += Number(isNote(item));
        return [];
      }
      if (isNote(item)) moved.set(item.start, start);
      return [{ ...item, start, length: Math.min(drawn(item.length), end - start) }];
    }
    if (isCut(item) || (item.start >= tuplet.end && endOf(item) <= end)) {
      removed += Number(isNote(item));
      return [];
    }
    if (item.start < tuplet.end || item.start >= end) return [item];
    // Starts in the time the notes now take, and lasts past it.
    shortened += Number(isNote(item));
    moved.set(item.start, end);
    return [{ ...item, start: end, length: endOf(item) - end }];
  };
  const notes = score.notes.flatMap(rewrite);
  const rests = (score.rests ?? []).flatMap(rewrite);
  const kept = (score.tuplets ?? []).filter((t) => t !== tuplet && !cut.includes(t));
  const { tuplets: _, ...rest } = score;
  return {
    score: { ...rest, notes: tidy(notes, moved), rests: sorted(rests), ...(kept.length > 0 && { tuplets: kept }) },
    at: tuplet.start,
    removed,
    shortened,
  };
}

export const setLength = (score: Score, item: ScoreItem, length: number) =>
  isFixed(score, item) ? unchanged(score, item) : place(score, { ...item, length }, item);

export function moveTo(score: Score, item: ScoreItem, start: number) {
  if (isFixed(score, item)) return unchanged(score, item);
  const latest = totalLength(score) - item.length;
  return place(score, { ...item, start: Math.max(0, Math.min(latest, start)) }, item);
}

export const remove = (score: Score, item: ScoreItem) => place(score, { start: item.start, length: item.length }, item);

export const setPitch = (score: Score, note: WrittenNote, pitch: { midi: number; alter: Alter }) =>
  change(score, note, pitch);

export function toggleMark(score: Score, item: ScoreItem, mark: Mark): Edit {
  const { marks = [] } = item;
  const opposites = OPPOSITES.find((group) => group.includes(mark)) ?? [mark];
  const others = marks.filter((m) => !opposites.includes(m));
  const next = marks.includes(mark) ? others : [...others, mark];
  return change(score, item, { marks: next.length ? next : undefined });
}

export const setFinger = (score: Score, note: WrittenNote, finger: Finger) =>
  change(score, note, { finger: note.finger === finger ? undefined : finger });

export const setLoudness = (score: Score, note: WrittenNote, loudness: Loudness) =>
  change(score, note, { loudness: note.loudness === loudness ? undefined : loudness });

export function canTie({ notes }: Score, note: WrittenNote) {
  const next = notes.find((n) => n.start === endOf(note));
  return next?.midi === note.midi;
}

export const toggleTie = (score: Score, note: WrittenNote) =>
  change(score, note, { tied: note.tied ? undefined : true });

export function toggleSpan(score: Score, note: WrittenNote, span: Span): Edit {
  const others = { ...note.spans };
  delete others[span];
  if (note.spans?.[span] !== undefined) return change(score, note, { spans: others });
  const next = score.notes.find((n) => n.start > note.start);
  if (!next) return unchanged(score, note);
  if (span === 'crescendo') delete others.diminuendo;
  if (span === 'diminuendo') delete others.crescendo;
  return change(score, note, { spans: { ...others, [span]: next.start } });
}

/** Ends a symbol on the note nearest to `start`, at least one note after the symbol begins. */
export function endSpanAt(score: Score, note: WrittenNote, span: Span, start: number): Edit {
  const after = score.notes.filter((n) => n.start > note.start);
  if (!after.length) return unchanged(score, note);
  const end = after.reduce((a, b) => (Math.abs(b.start - start) < Math.abs(a.start - start) ? b : a)).start;
  return end === note.spans?.[span]
    ? unchanged(score, note)
    : change(score, note, { spans: { ...note.spans, [span]: end } });
}

export function moveSpanEnd(score: Score, note: WrittenNote, span: Span, by: 1 | -1): Edit {
  const now = score.notes.findIndex((n) => n.start === note.spans?.[span]);
  const next = score.notes[now + by];
  return next && next.start > note.start ? endSpanAt(score, note, span, next.start) : unchanged(score, note);
}

export const measureOf = (score: Score, { start }: ScoreItem) => measureAt(score, start);

/** Adds or removes a symbol on the measure an item is in. */
export function toggleSign(score: Score, item: ScoreItem, sign: MeasureSign): Edit {
  const measure = measureOf(score, item);
  const { [measure]: now = [], ...signs } = score.signs ?? {};
  const rivals = ONE_PER_MEASURE.find((group) => group.includes(sign)) ?? [sign];
  const others = now.filter((s) => !rivals.includes(s));
  const next = now.includes(sign) ? others : [...others, sign];
  return { ...unchanged(score, item), score: { ...score, signs: next.length ? { ...signs, [measure]: next } : signs } };
}

/** The next longer or shorter length that can be written as one note. */
export function nextLength(length: number, by: 1 | -1) {
  const lengths = EDIT_VALUES.map(([value]) => value);
  return by > 0 ? lengths.findLast((l) => l > length) : lengths.find((l) => l < length);
}

/** The same note with its dot added or taken away, if it can have one. */
export function dotted(length: number) {
  const found = EDIT_VALUES.find(([value]) => value === length);
  if (!found) return undefined;
  const other = found[2] ? (length * 2) / 3 : length * 1.5;
  return EDIT_VALUES.some(([value]) => value === other) ? other : undefined;
}

const unchanged = (score: Score, { start }: ScoreItem): Edit => ({ score, at: start, removed: 0, shortened: 0 });

function change(score: Score, item: ScoreItem, changes: Partial<WrittenNote>): Edit {
  const next = { ...item, ...changes };
  for (const key of Object.keys(changes) as (keyof typeof next)[]) if (next[key] === undefined) delete next[key];
  return place(score, next, item);
}

const sorted = <T extends WrittenRest>(items: T[]) => items.sort((a, b) => a.start - b.start);

/** Puts notes in order, and drops ties and slurs that no longer lead anywhere. */
function tidy(notes: WrittenNote[], moved: Map<number, number>) {
  const ordered = sorted(notes);
  return ordered.map((note, i) => {
    const { tied, spans, ...rest } = note;
    if (!tied && !spans) return note;
    const next = ordered[i + 1];
    const kept = Object.entries(spans ?? {}).flatMap(([span, end]) => {
      const last = ordered.findLast((n) => n.start <= (moved.get(end) ?? end));
      return last && last.start > note.start ? [[span, last.start]] : [];
    });
    return {
      ...rest,
      ...(tied && next?.start === endOf(note) && next.midi === note.midi && { tied }),
      ...(kept.length > 0 && { spans: Object.fromEntries(kept) }),
    };
  });
}
