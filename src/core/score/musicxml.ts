import { measureAt } from './bars';
import { endOf, isNote, itemsOf, split, VALUES } from './items';
import { spell } from './spelling';
import { TICKS_PER_QUARTER } from './ticks';
import type { Jump, Mark, MeasureSign, Score, ScoreItem, Tuplet, WrittenNote } from './types';

/** Where each mark goes in MusicXML. Those that end a note go on its last piece. */
const MARKS: Partial<Record<Mark, { group?: string; tag: string; atEnd?: boolean }>> = {
  staccato: { group: 'articulations', tag: 'staccato' },
  tenuto: { group: 'articulations', tag: 'tenuto' },
  accent: { group: 'articulations', tag: 'accent' },
  breath: { group: 'articulations', tag: 'breath-mark', atEnd: true },
  break: { group: 'articulations', tag: 'caesura', atEnd: true },
  'down-bow': { group: 'technical', tag: 'down-bow' },
  'up-bow': { group: 'technical', tag: 'up-bow' },
  trill: { group: 'ornaments', tag: 'trill-mark' },
  hold: { tag: 'fermata', atEnd: true },
};
const WORDS: Partial<Record<Mark, string>> = { pizz: 'pizz.', arco: 'arco' };

/** The usual words, and what they mean to programs that play the file. */
const JUMPS: Record<Jump, [words: string, sound: string]> = {
  'to-coda': ['To Coda', 'tocoda="coda"'],
  fine: ['Fine', 'fine="yes"'],
  dc: ['D.C.', 'dacapo="yes"'],
  ds: ['D.S.', 'dalsegno="segno"'],
  'dc-al-fine': ['D.C. al Fine', 'dacapo="yes"'],
  'dc-al-coda': ['D.C. al Coda', 'dacapo="yes"'],
  'ds-al-fine': ['D.S. al Fine', 'dalsegno="segno"'],
  'ds-al-coda': ['D.S. al Coda', 'dalsegno="segno"'],
};

interface Line {
  /** Directions around the note, and notations on its first and last pieces. */
  before: string;
  after: string;
  onFirst: string;
  onLast: string;
}

export function toMusicXml(score: Score, title: string, part: string) {
  const bars: string[][] = Array.from({ length: Math.max(1, score.measures) }, () => []);
  const lines = linesOf(score.notes);

  let tiedFrom = false;
  for (const item of itemsOf(score)) {
    const note = isNote(item) ? item : undefined;
    const line = lines.get(item.start);
    const tuplet = (score.tuplets ?? []).find((t) => t.start <= item.start && item.start < t.end);
    // Inside a tuplet, each note and rest is written whole, as long as it is drawn.
    const pieces = tuplet ? [{ start: item.start, length: item.length }] : split(item.start, endOf(item), score);
    pieces.forEach((piece, i) => {
      const isFirst = i === 0;
      const isLast = i === pieces.length - 1;
      const bar = bars[measureAt(score, piece.start)];
      if (isFirst && note) bar.push(directionsBefore(note), line?.before ?? '', gracesXml(note, score.key.fifths));
      const ties = [(!isFirst || tiedFrom) && 'stop', (!isLast || note?.tied) && 'start'].filter(Boolean) as string[];
      const notations =
        (note ? ties.map((type) => `<tied type="${type}"/>`).join('') : '') +
        (isFirst ? (line?.onFirst ?? '') : '') +
        (isLast ? (line?.onLast ?? '') : '') +
        marksXml(item, isFirst, isLast) +
        (tuplet && item.start === tuplet.start ? '<tuplet type="start" bracket="yes"/>' : '') +
        (tuplet && endOf(item) === tuplet.end ? '<tuplet type="stop"/>' : '');
      bar.push(noteXml(piece.length, note, note ? ties : [], notations, score.key.fifths, tuplet));
      if (isLast && line) bar.push(line.after);
    });
    tiedFrom = Boolean(note?.tied);
  }

  const attributes =
    `<attributes><divisions>${TICKS_PER_QUARTER}</divisions><key><fifths>${score.key.fifths}</fifths></key>` +
    `<time><beats>${score.meters[0].beats}</beats><beat-type>${score.meters[0].beatType}</beat-type></time>` +
    '<clef><sign>G</sign><line>2</line></clef></attributes>' +
    '<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit>' +
    `<per-minute>${Math.round(score.bpm)}</per-minute></metronome></direction-type></direction>`;

  return (
    '<?xml version="1.0" encoding="UTF-8"?><score-partwise version="4.0">' +
    `<work><work-title>${escapeXml(title)}</work-title></work>` +
    `<part-list><score-part id="P1"><part-name>${escapeXml(part)}</part-name></score-part></part-list><part id="P1">` +
    bars
      .map((notes, i) => {
        const { before, after } = signsXml(score, i, i === bars.length - 1);
        const meter = i > 0 && score.meters.find((m) => m.measure === i);
        const time = meter
          ? `<attributes><time><beats>${meter.beats}</beats><beat-type>${meter.beatType}</beat-type></time></attributes>`
          : '';
        return `<measure number="${i + 1}">${before.barline}${i === 0 ? attributes : time}${before.signs}${notes.join('')}${after}</measure>`;
      })
      .join('') +
    '</part></score-partwise>'
  );
}

/** Slurs and hairpins, by the start of the note each end belongs to. Overlapping ones need different numbers. */
function linesOf(notes: WrittenNote[]) {
  const lines = new Map<number, Line>();
  const at = (start: number) => {
    const line = lines.get(start) ?? { before: '', after: '', onFirst: '', onLast: '' };
    lines.set(start, line);
    return line;
  };
  const numbering = () => {
    const busyUntil: number[] = [];
    return (start: number, end: number) => {
      const free = busyUntil.findIndex((until) => until < start);
      const index = free < 0 ? busyUntil.length : free;
      busyUntil[index] = end;
      return index + 1;
    };
  };
  const slurNumber = numbering();
  const wedgeNumber = numbering();
  for (const { start, spans } of notes) {
    for (const [span, end] of Object.entries(spans ?? {})) {
      if (span === 'slur') {
        const number = slurNumber(start, end);
        at(start).onFirst += `<slur type="start" number="${number}"/>`;
        at(end).onLast += `<slur type="stop" number="${number}"/>`;
      } else {
        const number = wedgeNumber(start, end);
        at(start).before += direction('below', `<wedge type="${span}" number="${number}"/>`);
        at(end).after += direction('below', `<wedge type="stop" number="${number}"/>`);
      }
    }
  }
  return lines;
}

/** Bar lines, endings, signs and jumps around one measure. */
function signsXml({ signs = {} }: Score, measure: number, isLast: boolean) {
  const has = (sign: MeasureSign, at = measure) => Boolean(signs[at]?.includes(sign));
  // Neighbouring measures with the same ending share one bracket.
  const endings = (['ending-1', 'ending-2'] as const).filter((e) => has(e));
  const ending = (type: 'start' | 'stop', neighbour: number) =>
    endings
      .filter((e) => !has(e, neighbour))
      .map((e) => `<ending number="${e.at(-1)}" type="${type}"/>`)
      .join('');
  const barline = (location: 'left' | 'right', content: string) =>
    content && `<barline location="${location}">${content}</barline>`;

  const opening = ending('start', measure - 1);
  const left = has('repeat-start')
    ? `<bar-style>heavy-light</bar-style>${opening}<repeat direction="forward"/>`
    : opening;
  const closing = ending('stop', measure + 1);
  const style = has('double-bar')
    ? 'light-light'
    : has('repeat-end') || has('final-bar') || isLast
      ? 'light-heavy'
      : undefined;
  const right =
    (style ? `<bar-style>${style}</bar-style>` : '') +
    closing +
    (has('repeat-end') ? '<repeat direction="backward"/>' : '');

  const marks = (['segno', 'coda'] as const)
    .filter((s) => has(s))
    .map((s) => direction('above', `<${s}/>`, `${s}="${s}"`))
    .join('');
  const jumps = Object.entries(JUMPS)
    .filter(([jump]) => has(jump as Jump))
    .map(([, [words, sound]]) => direction('above', `<words font-style="italic">${words}</words>`, sound))
    .join('');
  return { before: { barline: barline('left', left), signs: marks }, after: jumps + barline('right', right) };
}

const direction = (placement: 'above' | 'below', content: string, sound?: string) =>
  `<direction placement="${placement}"><direction-type>${content}</direction-type>${sound ? `<sound ${sound}/>` : ''}</direction>`;

function directionsBefore({ marks = [], loudness }: WrittenNote) {
  const words = marks.flatMap((mark) => WORDS[mark] ?? []);
  return (
    words.map((text) => direction('above', `<words font-style="italic">${text}</words>`)).join('') +
    (loudness ? direction('below', `<dynamics><${loudness}/></dynamics>`) : '')
  );
}

function marksXml(item: ScoreItem, isFirst: boolean, isLast: boolean) {
  const groups = new Map<string, string>();
  const add = (group: string, xml: string) => groups.set(group, (groups.get(group) ?? '') + xml);
  for (const mark of item.marks ?? []) {
    const place = MARKS[mark];
    if (place && (place.atEnd ? isLast : isFirst)) add(place.group ?? '', `<${place.tag}/>`);
  }
  if (isNote(item) && isFirst && item.finger !== undefined)
    add('technical', item.finger === 0 ? '<open-string/>' : `<fingering>${item.finger}</fingering>`);
  return [...groups].map(([group, xml]) => (group ? `<${group}>${xml}</${group}>` : xml)).join('');
}

function noteXml(
  length: number,
  note: WrittenNote | undefined,
  ties: string[],
  notations: string,
  fifths: number,
  tuplet?: Tuplet,
) {
  // In a tuplet a note is drawn longer than it lasts: three triplet eighths take the time of two.
  const drawn = tuplet ? Math.round((length * tuplet.actual) / tuplet.normal) : length;
  const [, type, dotted] = VALUES.find(([value]) => value <= drawn) ?? VALUES.at(-1)!;
  const modification = tuplet
    ? `<time-modification><actual-notes>${tuplet.actual}</actual-notes><normal-notes>${tuplet.normal}</normal-notes></time-modification>`
    : '';
  return (
    `<note>${note ? pitchXml(note, fifths) : '<rest/>'}<duration>${length}</duration>` +
    `${ties.map((t) => `<tie type="${t}"/>`).join('')}<type>${type}</type>${dotted ? '<dot/>' : ''}${modification}` +
    `${notations && `<notations>${notations}</notations>`}</note>`
  );
}

/** Grace notes have no duration of their own: they take theirs from the note before. */
const gracesXml = ({ graces = [] }: WrittenNote, fifths: number) =>
  graces
    .map(
      (grace) =>
        `<note><grace${grace.slash ? ' slash="yes"' : ''}/>${pitchXml({ start: 0, length: 0, ...grace }, fifths)}<type>eighth</type></note>`,
    )
    .join('');

function pitchXml({ midi, alter }: WrittenNote, fifths: number) {
  const spelling = spell(midi, fifths, alter);
  return (
    `<pitch><step>${'CDEFGAB'[spelling.letter]}</step>` +
    `${spelling.alter ? `<alter>${spelling.alter}</alter>` : ''}<octave>${spelling.octave}</octave></pitch>`
  );
}

function escapeXml(text: string) {
  return text.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
