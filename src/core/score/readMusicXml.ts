import { strFromU8, unzipSync } from 'fflate';
import { MAX_SECONDS } from '@/core/audio/decode';
import { EngineError } from '@/core/engine/types';
import { barFinder, totalLength } from './bars';
import { endOf } from './items';
import { TICKS_PER_QUARTER, WHOLE } from './ticks';
import type { Finger, Grace, Key, Loudness, Mark, MeasureSign, Meter, Score, Tuplet, WrittenNote } from './types';

const BEAT_TYPES: Meter['beatType'][] = [1, 2, 4, 8, 16, 32];

/** A note from the sheet music, in sixteenths from the first bar line. */
export interface PlacedNote {
  start: number;
  length: number;
  midi: number;
}

/** What a sheet-music file holds that the app can use. */
export interface SheetMusic {
  /** The violin part, as written. */
  score: Score;
  /** Every note of the piano part, for the backing. Empty when there is no piano. */
  piano: PlacedNote[];
  title?: string;
}

const EXTENSIONS = /\.(musicxml|xml|mxl)$/i;
export const ACCEPTED_SHEET_MUSIC = [
  '.musicxml',
  '.xml',
  '.mxl',
  'application/vnd.recordare.musicxml+xml',
  'application/vnd.recordare.musicxml',
].join(',');
export const isSheetMusic = (name: string) => EXTENSIONS.test(name);

/** A file can be small and still hold more music than a person would play. */
const LARGEST_FILE = 20_000_000;
/** Grace notes before one note, as a saved song allows. */
const MOST_GRACES = 8;
const MOST_NOTES = 20_000;
const MOST_MEASURES = 3000;
const DEFAULT_BPM = 96;
/** Slower than this is more likely a mistake in the file than music. */
const SLOWEST_BPM = 20;

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const LOUDNESSES: Loudness[] = ['pp', 'p', 'mp', 'mf', 'f', 'ff'];
const MARKS: Record<string, Mark> = {
  staccato: 'staccato',
  accent: 'accent',
  tenuto: 'tenuto',
  fermata: 'hold',
  'down-bow': 'down-bow',
  'up-bow': 'up-bow',
};

const unreadable = (why: string) => new EngineError('unreadable', why);
/** The longest length or move the app reads, in the file's own divisions. Far beyond any real score. */
const LONGEST_MOVE = 10_000_000;

/** A length or move from the file: a plain number that is not negative and not absurdly large. */
function amount(element: Element | null | undefined) {
  const value = Number(element?.textContent ?? 0);
  if (!Number.isFinite(value) || value < 0 || value > LONGEST_MOVE) throw unreadable('length');
  return value;
}

/**
 * Reads a MusicXML file, plain or compressed. The file may come from anyone: it is refused when it is too big, defines
 * entities, or holds more than the app could use.
 */
export function readMusicXml(file: ArrayBuffer, fileName: string): SheetMusic {
  if (file.byteLength > LARGEST_FILE) throw unreadable('too big');
  const text = /\.mxl$/i.test(fileName) ? unpack(new Uint8Array(file)) : new TextDecoder().decode(file);
  if (/<!ENTITY/i.test(text)) throw unreadable('entities');
  const document = new DOMParser().parseFromString(text, 'application/xml');
  if (document.querySelector('parsererror') || document.documentElement.nodeName !== 'score-partwise')
    throw unreadable('not MusicXML');

  const names = new Map(
    [...document.querySelectorAll('part-list > score-part')].map((p) => [
      p.getAttribute('id'),
      p.querySelector('part-name')?.textContent ?? '',
    ]),
  );
  const parts = [...document.querySelectorAll('score-partwise > part')].map((part) => ({
    element: part,
    name: names.get(part.getAttribute('id')) ?? '',
    staves: Number(part.querySelector('attributes > staves')?.textContent ?? 1),
  }));
  if (parts.length === 0) throw new EngineError('no-music');
  const isPiano = (p: (typeof parts)[number]) => /piano|keyboard|pno|klavier/i.test(p.name) || p.staves > 1;
  const pianoPart = parts.find(isPiano);
  const violinPart =
    parts.find((p) => /viol|vln|vl\./i.test(p.name) && !/viola|cello/i.test(p.name)) ??
    parts.find((p) => !isPiano(p)) ??
    parts[0];

  const violin = readPart(violinPart.element);
  const piano = pianoPart && pianoPart !== violinPart ? readPart(pianoPart.element).all : [];
  if (violin.melody.length === 0) throw new EngineError('no-music');
  // The backing is rendered for the whole song, so it is limited like a recording.
  if ((totalLength(violin.score) * 60) / (violin.score.bpm * TICKS_PER_QUARTER) > MAX_SECONDS)
    throw new EngineError('too-long');
  const title =
    document.querySelector('work > work-title')?.textContent?.trim() ||
    document.querySelector('movement-title')?.textContent?.trim() ||
    undefined;
  return { score: violin.score, piano, title };
}

/**
 * The score file named in an .mxl's container, or the first one in it. Only that file is unpacked: an archive can
 * hold many files that each unpack to far more than they take.
 */
function unpack(zip: Uint8Array) {
  const only = (wanted: (name: string) => boolean) => {
    try {
      let found = 0;
      return unzipSync(zip, {
        filter: (f) => {
          if (!wanted(f.name) || f.originalSize > LARGEST_FILE) return false;
          if (++found > 1) throw new Error('more than one file');
          return true;
        },
      });
    } catch (error) {
      throw unreadable(String(error));
    }
  };
  const container = only((name) => name === 'META-INF/container.xml')['META-INF/container.xml'];
  const named = container && strFromU8(container).match(/full-path="([^"]+)"/)?.[1];
  const files = named
    ? only((name) => name === named)
    : only((name) => !name.startsWith('META-INF/') && /\.(xml|musicxml)$/i.test(name));
  const score = Object.values(files)[0];
  if (!score) throw unreadable('no score in the archive');
  return strFromU8(score);
}

interface Event {
  start: number;
  end: number;
  /** Missing for a rest. */
  midi?: number;
  /** For notes in a tuplet: how many share the time of how many. */
  ratio?: [actual: number, normal: number];
  /** Starts a tuplet bracket. */
  bracket?: true;
  graces?: Grace[];
  voice: string;
  staff: string;
  chord: boolean;
  tied: boolean;
  marks: Mark[];
  finger?: Finger;
  loudness?: Loudness;
}

/** Reads one part: every note, and the score of its top line. */
function readPart(part: Element) {
  const measures = [...part.querySelectorAll(':scope > measure')];
  if (measures.length > MOST_MEASURES) throw unreadable('too many measures');
  let divisions = 1;
  let beats = 4;
  let beatType = 4;
  let fifths = 0;
  let minor = false;
  let bpm: number | undefined;
  let barStart = 0;
  let keySeen = false;
  const meters: Meter[] = [];
  /** Grace notes waiting for the next note in their voice. */
  const waiting = new Map<string, Grace[]>();
  let loudness: Loudness | undefined;
  const events: Event[] = [];
  const signs: Record<number, MeasureSign[]> = {};
  const sign = (index: number, value: MeasureSign) => {
    signs[index] ??= [];
    if (!signs[index].includes(value)) signs[index].push(value);
  };

  measures.forEach((measure, index) => {
    let cursor = 0;
    let longest = 0;
    let lastStart = 0;
    const firstBarLength = () => (beats * WHOLE) / beatType;
    for (const child of measure.children) {
      switch (child.nodeName) {
        case 'attributes': {
          const given = child.querySelector('divisions');
          if (given) {
            divisions = amount(given);
            if (!Number.isInteger(divisions) || divisions < 1) throw unreadable('divisions');
          }
          const key = child.querySelector('key');
          // The first key is the key of the score: a later change would be shown from the start.
          if (key && !keySeen) {
            keySeen = true;
            fifths = Math.max(-7, Math.min(7, Math.round(Number(key.querySelector('fifths')?.textContent) || 0)));
            minor = key.querySelector('mode')?.textContent === 'minor';
          }
          const signature = child.querySelector('time');
          if (signature) {
            beats = Number(signature.querySelector('beats')?.textContent ?? beats);
            beatType = Number(signature.querySelector('beat-type')?.textContent ?? beatType);
            // Beat types other than whole, half, quarter, eighth, 16th or 32nd notes cannot be written.
            if (
              !BEAT_TYPES.includes(beatType as Meter['beatType']) ||
              !Number.isInteger(beats) ||
              beats < 1 ||
              beats > 32
            )
              throw new EngineError('time-signature');
            // A later time signature in the same measure replaces the earlier one.
            if (meters.at(-1)?.measure === index) meters.pop();
            const last = meters.at(-1);
            if (!last || last.beats !== beats || last.beatType !== beatType)
              meters.push({ measure: index, beats, beatType: beatType as Meter['beatType'] });
          }
          break;
        }
        case 'direction': {
          const tempo = Number(child.querySelector('sound')?.getAttribute('tempo'));
          const perMinute = Number(child.querySelector('metronome per-minute')?.textContent);
          bpm ??= tempo || perMinute || undefined;
          const dynamic = child.querySelector('dynamics > *')?.nodeName as Loudness | undefined;
          if (dynamic && LOUDNESSES.includes(dynamic)) loudness = dynamic;
          break;
        }
        case 'sound':
          bpm ??= Number(child.getAttribute('tempo')) || undefined;
          break;
        case 'backup':
          cursor -= amount(child.querySelector('duration'));
          if (cursor < 0) throw unreadable('backup before the bar line');
          break;
        case 'forward':
          cursor += amount(child.querySelector('duration'));
          break;
        case 'barline':
          readBarline(child, index, sign);
          break;
        case 'note': {
          const voice = child.querySelector(':scope > voice')?.textContent ?? '1';
          const staff = child.querySelector(':scope > staff')?.textContent ?? '1';
          const midi = midiOf(child.querySelector(':scope > pitch'));
          const grace = child.querySelector(':scope > grace');
          if (grace) {
            // Played before the next note in the same voice, taking no written time.
            if (midi !== undefined)
              // A song keeps at most eight before one note: the last eight of a longer run.
              waiting.set(
                `${staff}/${voice}`,
                [
                  ...(waiting.get(`${staff}/${voice}`) ?? []),
                  { midi, ...(grace.getAttribute('slash') === 'yes' && { slash: true }) },
                ].slice(-MOST_GRACES),
              );
            break;
          }
          const duration = amount(child.querySelector(':scope > duration'));
          const chord = Boolean(child.querySelector(':scope > chord'));
          const start = chord ? lastStart : cursor;
          if (!chord) cursor += duration;
          lastStart = start;
          longest = Math.max(longest, cursor);
          const isRest = Boolean(child.querySelector(':scope > rest'));
          if ((midi === undefined && !isRest) || duration <= 0) break;
          const toTicks = (d: number) => barStart + (d * TICKS_PER_QUARTER) / divisions;
          const finger = Number(child.querySelector('technical > fingering')?.textContent);
          const modification = child.querySelector(':scope > time-modification');
          const ratio = modification && ratioOf(modification);
          const graces = midi === undefined ? undefined : waiting.get(`${staff}/${voice}`);
          if (graces) waiting.delete(`${staff}/${voice}`);
          events.push({
            start: toTicks(start),
            end: toTicks(start + duration),
            midi,
            ...(ratio && { ratio }),
            ...(ratio && child.querySelector('notations > tuplet[type="start"]') && { bracket: true as const }),
            ...(graces && { graces }),
            voice,
            staff,
            chord,
            tied: Boolean(child.querySelector('notations > tied[type="start"], :scope > tie[type="start"]')),
            marks: Object.entries(MARKS)
              .filter(([name]) => child.querySelector(`notations ${name}`))
              .map(([, mark]) => mark),
            ...(finger >= 0 && finger <= 4 && Number.isInteger(finger) && { finger: finger as Finger }),
            ...(loudness && { loudness }),
          });
          loudness = undefined;
          if (events.length > MOST_NOTES) throw unreadable('too many notes');
          break;
        }
      }
    }
    // A short first measure is a pickup: its notes end at the first bar line.
    const length = (longest * TICKS_PER_QUARTER) / divisions;
    if (index === 0 && measure.getAttribute('implicit') === 'yes' && length < firstBarLength()) {
      const pad = firstBarLength() - length;
      for (const e of events) {
        e.start += pad;
        e.end += pad;
      }
    }
    barStart += firstBarLength();
  });

  const count = Math.max(1, measures.length);
  if (meters[0]?.measure !== 0) meters.unshift({ measure: 0, beats: 4, beatType: 4 });
  const bars = { meters, measures: count };
  // An overfull last bar would put notes after the end of the score.
  const end = totalLength(bars);
  const inside = events
    .filter((e) => Math.round(e.start) < end)
    .map((e) => ({ ...e, start: Math.round(e.start), end: Math.min(Math.round(e.end), end) }));
  const all = inside
    .flatMap(({ start, end, midi }) => (midi === undefined ? [] : [{ start, length: end - start, midi }]))
    .filter((n) => n.length > 0)
    .sort((a, b) => a.start - b.start || a.midi - b.midi);
  const line = topLine(inside);
  const tuplets = tupletsOf(line, bars);
  const inTuplet = (item: { start: number }) => tuplets.some((t) => t.start <= item.start && item.start < t.end);
  const notes = line.flatMap(({ midi, ratio: _, bracket: __, ...item }) =>
    midi === undefined ? [] : [{ ...item, midi }],
  );
  // Rests inside a tuplet are listed: the gaps there cannot be worked out.
  const rests = line.flatMap(({ midi, start, length }) =>
    midi === undefined && inTuplet({ start }) ? [{ start, length }] : [],
  );
  const score: Score = {
    notes,
    ...(rests.length > 0 && { rests }),
    ...(Object.keys(signs).length > 0 && { signs }),
    key: keyOf(fifths, minor),
    meters,
    ...(tuplets.length > 0 && { tuplets }),
    bpm: bpm && bpm >= SLOWEST_BPM && bpm <= 400 ? bpm : DEFAULT_BPM,
    measures: count,
  };
  return { score, all, melody: notes };
}

function midiOf(pitch: Element | null) {
  if (!pitch) return undefined;
  const step = STEPS[pitch.querySelector('step')?.textContent ?? ''];
  const octave = Number(pitch.querySelector('octave')?.textContent);
  if (step === undefined || !Number.isFinite(octave)) return undefined;
  const midi = 12 * (octave + 1) + step + Math.round(Number(pitch.querySelector('alter')?.textContent) || 0);
  return midi >= 0 && midi <= 127 ? midi : undefined;
}

function ratioOf(modification: Element): [number, number] | undefined {
  const actual = Number(modification.querySelector('actual-notes')?.textContent);
  const normal = Number(modification.querySelector('normal-notes')?.textContent);
  const fits = (n: number) => Number.isInteger(n) && n >= 1 && n <= 16;
  return fits(actual) && fits(normal) && actual !== normal ? [actual, normal] : undefined;
}

type LineItem = Omit<WrittenNote, 'midi'> & { midi?: number; ratio?: [number, number]; bracket?: true };

/**
 * Notes in a row that share one ratio make a tuplet. A new one starts at each bracket, at each bar line, and, without
 * brackets, once a tuplet is full: three triplet eighths take the time of two eighths.
 */
function tupletsOf(line: LineItem[], bars: Pick<Score, 'meters' | 'measures'>): Tuplet[] {
  const tuplets: Tuplet[] = [];
  const measureAt = barFinder(bars);
  /** The shortest note of the last tuplet, as drawn. */
  let shortest = Infinity;
  for (const item of line) {
    const last = tuplets.at(-1);
    const [actual, normal] = item.ratio ?? [];
    if (!actual || !normal) continue;
    if (measureAt(item.start) !== measureAt(endOf(item) - 1)) throw unreadable('tuplet across a bar line');
    const drawn = (item.length * actual) / normal;
    const goesOn =
      last &&
      !item.bracket &&
      last.end === item.start &&
      last.actual === actual &&
      last.normal === normal &&
      measureAt(last.start) === measureAt(item.start) &&
      last.end - last.start < normal * Math.min(shortest, drawn);
    if (goesOn) {
      last.end = endOf(item);
      shortest = Math.min(shortest, drawn);
    } else {
      tuplets.push({ start: item.start, end: endOf(item), actual, normal });
      shortest = drawn;
    }
  }
  return tuplets;
}

/** The highest note of each chord in the first voice of the first staff, and its rests, without overlaps. */
function topLine(events: Event[]): LineItem[] {
  const first = events.find((e) => e.staff === '1' && e.midi !== undefined);
  const line = events.filter((e) => e.staff === '1' && e.voice === (first?.voice ?? '1'));
  const tops = new Map<number, Event>();
  for (const e of line) {
    const now = tops.get(e.start);
    if (!now || (e.midi !== undefined && (now.midi === undefined || now.midi < e.midi))) tops.set(e.start, e);
  }
  // Grace notes come before the whole chord, so they go on the note that is kept.
  for (const e of line) {
    const top = tops.get(e.start);
    if (e.graces && top && !top.graces) tops.set(e.start, { ...top, graces: e.graces });
  }
  const items = [...tops.values()].sort((a, b) => a.start - b.start);
  const written: LineItem[] = [];
  items.forEach((e, i) => {
    const end = Math.min(e.end, items[i + 1]?.start ?? Infinity);
    if (end <= e.start) return;
    written.push({
      start: e.start,
      length: end - e.start,
      ...(e.midi !== undefined && { midi: e.midi }),
      ...(e.ratio && { ratio: e.ratio }),
      ...(e.bracket && { bracket: e.bracket }),
      ...(e.graces && { graces: e.graces }),
      ...(e.tied && { tied: true }),
      ...(e.marks.length > 0 && { marks: e.marks }),
      ...(e.finger !== undefined && { finger: e.finger }),
      ...(e.loudness && { loudness: e.loudness }),
    });
  });
  return written;
}

function readBarline(barline: Element, index: number, sign: (index: number, value: MeasureSign) => void) {
  const repeat = barline.querySelector('repeat')?.getAttribute('direction');
  if (repeat === 'forward') sign(index, 'repeat-start');
  const ending = barline.querySelector('ending');
  if (ending?.getAttribute('type') === 'start') {
    const number = ending.getAttribute('number')?.trim();
    if (number === '1') sign(index, 'ending-1');
    if (number === '2') sign(index, 'ending-2');
  }
  if (repeat === 'backward') sign(index, 'repeat-end');
  const style = barline.querySelector('bar-style')?.textContent;
  if (style === 'light-heavy' && repeat !== 'backward') sign(index, 'final-bar');
  if (style === 'light-light') sign(index, 'double-bar');
}

function keyOf(fifths: number, minor: boolean): Key {
  const major = (((fifths * 7) % 12) + 12) % 12;
  return {
    tonic: minor ? (major + 9) % 12 : major,
    minor,
    fifths,
    scale: [0, 2, 4, 5, 7, 9, 11].map((step) => (major + step) % 12),
  };
}
