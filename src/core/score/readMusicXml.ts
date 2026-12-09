import { strFromU8, unzipSync } from 'fflate';
import { MAX_SECONDS } from '@/core/audio/decode';
import { EngineError } from '@/core/engine/types';
import { totalLength } from './bars';
import { TICKS_PER_QUARTER, WHOLE } from './ticks';
import type { Finger, Key, Loudness, Mark, MeasureSign, Meter, Score, WrittenNote } from './types';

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
  /** Violin notes too short to write in sixteenths, which were left out. */
  shortNotes: number;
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
  return { score: violin.score, piano, title, shortNotes: violin.shortNotes };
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
  midi: number;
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
  let time: string | undefined;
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
          if (key) {
            fifths = Math.max(-7, Math.min(7, Math.round(Number(key.querySelector('fifths')?.textContent) || 0)));
            minor = key.querySelector('mode')?.textContent === 'minor';
          }
          const signature = child.querySelector('time');
          if (signature) {
            beats = Number(signature.querySelector('beats')?.textContent ?? beats);
            beatType = Number(signature.querySelector('beat-type')?.textContent ?? beatType);
            // A score has one time signature, so music that changes it cannot be written yet.
            if (time !== undefined && time !== `${beats}/${beatType}`) throw new EngineError('time-signature');
            time = `${beats}/${beatType}`;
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
          const duration = amount(child.querySelector(':scope > duration'));
          const chord = Boolean(child.querySelector(':scope > chord'));
          const start = chord ? lastStart : cursor;
          if (!chord) cursor += duration;
          lastStart = start;
          longest = Math.max(longest, cursor);
          const pitch = child.querySelector(':scope > pitch');
          if (!pitch || child.querySelector(':scope > grace') || duration <= 0) break;
          const step = STEPS[pitch.querySelector('step')?.textContent ?? ''];
          const octave = Number(pitch.querySelector('octave')?.textContent);
          if (step === undefined || !Number.isFinite(octave)) break;
          const midi = 12 * (octave + 1) + step + Math.round(Number(pitch.querySelector('alter')?.textContent) || 0);
          if (!(midi >= 0 && midi <= 127)) break;
          const toTicks = (d: number) => barStart + (d * TICKS_PER_QUARTER) / divisions;
          const finger = Number(child.querySelector('technical > fingering')?.textContent);
          events.push({
            start: toTicks(start),
            end: toTicks(start + duration),
            midi,
            voice: child.querySelector(':scope > voice')?.textContent ?? '1',
            staff: child.querySelector(':scope > staff')?.textContent ?? '1',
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

  // Beat types other than whole, half, quarter, eighth, 16th or 32nd notes cannot be written.
  if (!BEAT_TYPES.includes(beatType as Meter['beatType']) || !Number.isInteger(beats) || beats < 1 || beats > 32)
    throw new EngineError('time-signature');
  const barLength = (beats * WHOLE) / beatType;
  const count = Math.max(1, measures.length);
  // An overfull last bar would put notes after the end of the score.
  const end = count * barLength;
  const inside = events.filter((e) => Math.round(e.start) < end).map((e) => ({ ...e, end: Math.min(e.end, end) }));
  const all = inside
    .map(({ start, end, midi }) => ({ start: Math.round(start), length: Math.round(end) - Math.round(start), midi }))
    .filter((n) => n.length > 0)
    .sort((a, b) => a.start - b.start || a.midi - b.midi);
  const { written: melody, shortNotes } = topLine(inside);
  const score: Score = {
    notes: melody,
    ...(Object.keys(signs).length > 0 && { signs }),
    key: keyOf(fifths, minor),
    meters: [{ measure: 0, beats, beatType: beatType as Meter['beatType'] }],
    bpm: bpm && bpm >= SLOWEST_BPM && bpm <= 400 ? bpm : DEFAULT_BPM,
    measures: count,
  };
  return { score, all, melody, shortNotes };
}

/**
 * The highest note of each chord in the first voice of the first staff, rounded to sixteenths, without overlaps.
 * Notes that round onto the one before are left out, and counted.
 */
function topLine(events: Event[]) {
  const first = events.find((e) => e.staff === '1');
  const line = events.filter((e) => e.staff === '1' && e.voice === (first?.voice ?? '1'));
  const tops = new Map<number, Event>();
  for (const e of line) if (!tops.has(e.start) || tops.get(e.start)!.midi < e.midi) tops.set(e.start, e);
  const notes = [...tops.values()].sort((a, b) => a.start - b.start);
  const written: WrittenNote[] = [];
  let shortNotes = 0;
  notes.forEach((e, i) => {
    const start = Math.round(e.start);
    const next = notes[i + 1] ? Math.round(notes[i + 1].start) : Infinity;
    const end = Math.min(Math.max(Math.round(e.end), start + 1), next);
    if (end <= start || written.some((w) => w.start === start)) {
      shortNotes++;
      return;
    }
    written.push({
      start,
      length: end - start,
      midi: e.midi,
      ...(e.tied && { tied: true }),
      ...(e.marks.length > 0 && { marks: e.marks }),
      ...(e.finger !== undefined && { finger: e.finger }),
      ...(e.loudness && { loudness: e.loudness }),
    });
  });
  return { written, shortNotes };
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
