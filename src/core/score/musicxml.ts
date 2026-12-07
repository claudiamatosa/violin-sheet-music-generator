import type { Score } from './types';

const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const VALUES: [length: number, type: string, dotted: boolean][] = [
  [16, 'whole', false],
  [12, 'half', true],
  [8, 'half', false],
  [6, 'quarter', true],
  [4, 'quarter', false],
  [3, 'eighth', true],
  [2, 'eighth', false],
  [1, '16th', false],
];

interface Piece {
  start: number;
  length: number;
  midi?: number;
  tiedFrom: boolean;
  tiedTo: boolean;
}

export function toMusicXml(score: Score, title: string, part: string) {
  const barLength = score.beatsPerBar * 4;
  const bars: string[][] = Array.from({ length: Math.max(1, score.measures) }, () => []);

  let position = 0;
  const write = (start: number, end: number, midi?: number) => {
    for (const piece of split(start, end, barLength, midi)) {
      bars[Math.floor(piece.start / barLength)].push(noteXml(piece, score.key.fifths));
    }
  };
  for (const note of score.notes) {
    if (note.start > position) write(position, note.start);
    write(note.start, note.start + note.length, note.midi);
    position = note.start + note.length;
  }
  const end = bars.length * barLength;
  if (position < end) write(position, end);

  const attributes =
    `<attributes><divisions>4</divisions><key><fifths>${score.key.fifths}</fifths></key>` +
    `<time><beats>${score.beatsPerBar}</beats><beat-type>4</beat-type></time>` +
    '<clef><sign>G</sign><line>2</line></clef></attributes>' +
    '<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit>' +
    `<per-minute>${Math.round(score.bpm)}</per-minute></metronome></direction-type></direction>`;

  return (
    '<?xml version="1.0" encoding="UTF-8"?><score-partwise version="4.0">' +
    `<work><work-title>${escapeXml(title)}</work-title></work>` +
    `<part-list><score-part id="P1"><part-name>${escapeXml(part)}</part-name></score-part></part-list><part id="P1">` +
    bars
      .map((notes, i) => {
        const last = i === bars.length - 1;
        const barline = last ? '<barline location="right"><bar-style>light-heavy</bar-style></barline>' : '';
        return `<measure number="${i + 1}">${i === 0 ? attributes : ''}${notes.join('')}${barline}</measure>`;
      })
      .join('') +
    '</part></score-partwise>'
  );
}

/** Breaks a note at bar lines, and wherever needed to keep the beats easy to see. */
function split(start: number, end: number, barLength: number, midi?: number): Piece[] {
  const pieces: Piece[] = [];
  for (let at = start; at < end; ) {
    const left = Math.min(end - at, barLength - (at % barLength));
    const toBeat = (4 - (at % 4)) % 4;
    const [length] = VALUES.find(
      ([value]) => value <= left && (toBeat === 0 || value <= toBeat || (at % 2 === 0 && value === 4)),
    )!;
    pieces.push({ start: at, length, midi, tiedFrom: at > start, tiedTo: at + length < end });
    at += length;
  }
  return pieces;
}

function noteXml({ length, midi, tiedFrom, tiedTo }: Piece, fifths: number) {
  const [, type, dotted] = VALUES.find(([value]) => value === length)!;
  const value = `<type>${type}</type>${dotted ? '<dot/>' : ''}`;
  if (midi === undefined) return `<note><rest/><duration>${length}</duration>${value}</note>`;

  const [step, accidental] = (fifths < 0 ? FLATS : SHARPS)[midi % 12];
  const alter = accidental ? `<alter>${accidental === '#' ? 1 : -1}</alter>` : '';
  const ties = [tiedFrom && 'stop', tiedTo && 'start'].filter(Boolean);
  return (
    `<note><pitch><step>${step}</step>${alter}<octave>${Math.floor(midi / 12) - 1}</octave></pitch>` +
    `<duration>${length}</duration>${ties.map((t) => `<tie type="${t}"/>`).join('')}${value}` +
    (ties.length ? `<notations>${ties.map((t) => `<tied type="${t}"/>`).join('')}</notations>` : '') +
    '</note>'
  );
}

function escapeXml(text: string) {
  return text.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
