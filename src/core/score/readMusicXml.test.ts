import { zipSync } from 'fflate';
import { describe, expect, test } from 'vitest';
import { EngineError } from '@/core/engine/types';
import { ATTRIBUTES, bytes, musicXml, mxl, note, odeToJoy } from '@/test/musicXml';
import { barLength } from './bars';
import { endOf } from './items';
import { isSheetMusic, readMusicXml } from './readMusicXml';
import { SIXTEENTH as S } from './ticks';

const read = (xml: string, name = 'song.musicxml') => readMusicXml(bytes(xml), name);
const violin = (...measures: string[]) => musicXml({ parts: [{ name: 'Violin', measures }] });
const reason = (run: () => unknown) => {
  try {
    run();
  } catch (error) {
    return error instanceof EngineError ? error.reason : String(error);
  }
  return 'no error';
};

describe('Ode to Joy', () => {
  const { score, piano, title } = readMusicXml(odeToJoy(), 'ode-to-joy.musicxml');

  test('reads the violin part', () => {
    expect(title).toBe('Ode to Joy');
    expect(score).toMatchObject({ measures: 16, meters: [{ measure: 0, beats: 4, beatType: 4 }], bpm: 96 });
    expect(score.key).toMatchObject({ fifths: 2, tonic: 2, minor: false });
    expect(score.notes).toHaveLength(62);
    expect(score.notes[0]).toEqual({ start: 0, length: 4 * S, midi: 78 });
    expect(score.notes.find((n) => n.start === 48 * S)).toMatchObject({ length: 6 * S, midi: 78 });
  });

  test('reads every piano note', () => {
    expect(piano).toHaveLength(192 + 32);
    expect(piano.filter((n) => n.start === 0).map((n) => n.midi)).toEqual([50, 62, 66, 69]);
  });
});

test('keeps the top note of chords and the first voice', () => {
  const { score } = read(
    violin(
      note('C5', 2) +
        note('E5', 2, '', { chord: true }) +
        note('D5', 2) +
        '<backup><duration>4</duration></backup>' +
        note('G4', 4, '', { voice: 2 }),
    ),
  );
  expect(score.notes).toEqual([
    { start: 0, length: 8 * S, midi: 76 },
    { start: 8 * S, length: 8 * S, midi: 74 },
  ]);
});

test('keeps triplets exactly', () => {
  const attributes = ATTRIBUTES.replace('<divisions>1</divisions>', '<divisions>3</divisions>');
  const { score } = readMusicXml(
    bytes(
      musicXml({
        parts: [
          { name: 'Violin', attributes, measures: [note('C5', 1) + note('D5', 1) + note('E5', 1) + note('F5', 9)] },
        ],
      }),
    ),
    'triplets.musicxml',
  );
  expect(score.notes.map((n) => [n.start, n.length])).toEqual([
    [0, 320],
    [320, 320],
    [640, 320],
    [960, 12 * S],
  ]);
});

test('pads a pickup measure', () => {
  const xml = violin(note('G4', 1), note('C5', 4)).replace(
    '<measure number="1">',
    '<measure number="0" implicit="yes">',
  );
  const { score } = read(xml);
  expect(score.notes.map((n) => n.start)).toEqual([12 * S, 16 * S]);
  expect(score.measures).toBe(2);
});

test('counts 6/8 as three quarter notes', () => {
  const attributes = ATTRIBUTES.replace(
    '<beats>4</beats><beat-type>4</beat-type>',
    '<beats>6</beats><beat-type>8</beat-type>',
  );
  const { score } = readMusicXml(
    bytes(musicXml({ parts: [{ name: 'Violin', attributes, measures: [note('C5', 3), note('D5', 3)] }] })),
    'six.musicxml',
  );
  expect(score.meters).toEqual([{ measure: 0, beats: 6, beatType: 8 }]);
  expect(barLength(score.meters[0])).toBe(12 * S);
  expect(score.notes[1].start).toBe(12 * S);
});

test('keeps ties, fingering, dynamics and articulations', () => {
  const marks =
    '<notations><tied type="start"/><articulations><staccato/><accent/><tenuto/></articulations><fermata/><technical><down-bow/><fingering>3</fingering></technical></notations>';
  const { score } = read(
    violin(
      '<direction><direction-type><dynamics><mf/></dynamics></direction-type></direction>' +
        note('C5', 2, marks) +
        note('C5', 2, '<notations><technical><up-bow/></technical></notations>'),
    ),
  );
  expect(score.notes[0]).toMatchObject({
    tied: true,
    finger: 3,
    loudness: 'mf',
    marks: expect.arrayContaining(['staccato', 'accent', 'tenuto', 'hold', 'down-bow']),
  });
  expect(score.notes[1].marks).toEqual(['up-bow']);
});

test('keeps repeats, endings and the final bar line', () => {
  const { score } = read(
    violin(
      `<barline location="left"><repeat direction="forward"/></barline>${note('C5', 4)}`,
      '<barline location="left"><ending number="1" type="start"/></barline>' +
        note('D5', 4) +
        '<barline location="right"><repeat direction="backward"/></barline>',
      '<barline location="left"><ending number="2" type="start"/></barline>' +
        note('E5', 4) +
        '<barline location="right"><bar-style>light-heavy</bar-style></barline>',
    ),
  );
  expect(score.signs).toEqual({ 0: ['repeat-start'], 1: ['ending-1', 'repeat-end'], 2: ['ending-2', 'final-bar'] });
});

test('uses the first part when no part is a violin, and finds the piano by its two staves', () => {
  const twoStaves = ATTRIBUTES.replace('</attributes>', '<staves>2</staves></attributes>');
  const { score, piano } = readMusicXml(
    bytes(
      musicXml({
        parts: [
          { name: 'Flute', measures: [note('A5', 4)] },
          {
            name: 'Keys',
            attributes: twoStaves,
            measures: [
              `${note('C4', 4, '', { staff: 1 })}<backup><duration>4</duration></backup>${note('C3', 4, '', { staff: 2 })}`,
            ],
          },
        ],
      }),
    ),
    'duet.musicxml',
  );
  expect(score.notes[0].midi).toBe(81);
  expect(piano.map((n) => n.midi)).toEqual([48, 60]);
});

test('reads the tempo, or uses 96', () => {
  expect(read(violin(note('C5', 4))).score.bpm).toBe(96);
  expect(read(violin(`<direction><sound tempo="120"/></direction>${note('C5', 4)}`)).score.bpm).toBe(120);
});

test('opens compressed .mxl files', () => {
  const { score } = readMusicXml(mxl(violin(note('C5', 4)), 'inside/score.xml'), 'song.mxl');
  expect(score.notes).toEqual([{ start: 0, length: 16 * S, midi: 72 }]);
});

test('fails with no-music when there are no notes', () => {
  expect(reason(() => read(violin(note(null, 4))))).toBe('no-music');
});

test('refuses entities, broken files, huge files and too many notes', () => {
  const entity = violin(note('C5', 4)).replace('<score-partwise', '<!DOCTYPE s [<!ENTITY a "aaaa">]><score-partwise');
  expect(reason(() => read(entity))).toBe('unreadable');
  expect(reason(() => read('<score-partwise><part'))).toBe('unreadable');
  expect(reason(() => readMusicXml(new ArrayBuffer(20_000_001), 'big.musicxml'))).toBe('unreadable');
  const many = violin(...Array.from({ length: 5001 }, () => note('C5', 1).repeat(4)));
  expect(reason(() => read(many))).toBe('unreadable');
});

test('knows sheet music by its file name', () => {
  expect(['a.musicxml', 'b.MXL', 'c.xml'].map(isSheetMusic)).toEqual([true, true, true]);
  expect(['a.mp3', 'b.pdf', 'musicxml'].map(isSheetMusic)).toEqual([false, false, false]);
});

test('refuses music longer than a recording could be', () => {
  const slow = (bpm: number, bars: number) =>
    violin(
      `<direction><sound tempo="${bpm}"/></direction>${note('C5', 4)}`,
      ...Array.from({ length: bars - 1 }, () => note('C5', 4)),
    );
  expect(reason(() => read(slow(20, 3000)))).toBe('too-long');
  expect(read(slow(5, 2)).score.bpm).toBe(96);
});

describe('files the app cannot use as they are', () => {
  const bars = (attributes: string, ...measures: string[]) =>
    readMusicXml(bytes(musicXml({ parts: [{ name: 'Violin', attributes, measures }] })), 'bars.musicxml');
  const time = (beats: number, type: number) =>
    ATTRIBUTES.replace(
      '<beats>4</beats><beat-type>4</beat-type>',
      `<beats>${beats}</beats><beat-type>${type}</beat-type>`,
    );

  test('says when the time signature changes', () => {
    const change = `<attributes><time><beats>2</beats><beat-type>4</beat-type></time></attributes>${note('C5', 2)}`;
    expect(reason(() => read(violin(note('C5', 4), change)))).toBe('time-signature');
  });

  test('reads time signatures in eighth notes', () => {
    expect(bars(time(9, 8), note('C5', 4) + note('D5', 0.5)).score.meters).toEqual([
      { measure: 0, beats: 9, beatType: 8 },
    ]);
    expect(bars(time(3, 8), note('C5', 1) + note('D5', 0.5)).score.notes.map((n) => n.length)).toEqual([960, 480]);
    expect(reason(() => bars(time(3, 5), note('C5', 1)))).toBe('time-signature');
  });

  test('keeps every note inside the score, even from an overfull last bar', () => {
    const { score } = read(violin(note('C5', 4), note('D5', 4) + note('E5', 4)));
    expect(score.measures).toBe(2);
    expect(score.notes.every((n) => endOf(n) <= 32 * S)).toBe(true);
    expect(score.notes.map((n) => n.midi)).toEqual([72, 74]);
  });

  test('refuses lengths and moves that are not ordinary numbers', () => {
    for (const bad of ['1e300', 'many', '-4', '0'])
      expect(
        reason(() =>
          read(violin(`<note><pitch><step>C</step><octave>5</octave></pitch><duration>${bad}</duration></note>`)),
        ),
      ).toBe(bad === '0' ? 'no-music' : 'unreadable');
    expect(reason(() => read(violin(`<backup><duration>8</duration></backup>${note('C5', 4)}`)))).toBe('unreadable');
    expect(
      reason(() => bars(ATTRIBUTES.replace('<divisions>1</divisions>', '<divisions>0.5</divisions>'), note('C5', 4))),
    ).toBe('unreadable');
  });

  test('leaves out pitches no instrument has, and keeps the key within seven sharps or flats', () => {
    const { score } = read(violin(note('C5', 2) + note('C5', 2).replace('<octave>5</octave>', '<octave>99</octave>')));
    expect(score.notes.map((n) => n.midi)).toEqual([72]);
    const nine = bars(ATTRIBUTES.replace('<fifths>0</fifths>', '<fifths>9</fifths>'), note('C5', 4));
    expect(nine.score.key.fifths).toBe(7);
  });

  test('keeps notes shorter than a sixteenth', () => {
    const attributes = ATTRIBUTES.replace('<divisions>1</divisions>', '<divisions>8</divisions>');
    const thirtySeconds =
      ['C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6'].map((p) => note(p, 1)).join('') + note('C5', 24);
    const music = bars(attributes, thirtySeconds);
    expect(music.score.notes.map((n) => n.length)).toEqual([120, 120, 120, 120, 120, 120, 120, 120, 2880]);
    expect(music.shortNotes).toBe(0);
  });

  test('opens only the score an .mxl names', () => {
    const enc = (t: string) => new TextEncoder().encode(t);
    const container = (path: string) =>
      enc(`<container><rootfiles><rootfile full-path="${path}"/></rootfiles></container>`);
    const files = { 's.xml': enc(violin(note('C5', 4))), 'big.bin': new Uint8Array(1000) };
    const good = zipSync({ 'META-INF/container.xml': container('s.xml'), ...files });
    expect(readMusicXml(good.buffer as ArrayBuffer, 'x.mxl').score.notes).toHaveLength(1);
    const missing = zipSync({ 'META-INF/container.xml': container('gone.xml'), ...files });
    expect(reason(() => readMusicXml(missing.buffer as ArrayBuffer, 'x.mxl'))).toBe('unreadable');
  });
});
