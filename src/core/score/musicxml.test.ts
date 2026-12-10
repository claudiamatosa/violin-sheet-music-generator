import { expect, test } from 'vitest';
import { toMusicXml } from './musicxml';
import { SIXTEENTH as S } from './ticks';
import type { Score } from './types';

const score = (notes: Score['notes'], extra: Partial<Score> = {}): Score => ({
  notes,
  key: { tonic: 0, minor: false, fifths: 0, scale: [0, 2, 4, 5, 7, 9, 11] },
  meters: [{ measure: 0, beats: 4, beatType: 4 }],
  bpm: 96,
  measures: 1,
  ...extra,
});
const parse = (s: Score, title = 'Song') => new DOMParser().parseFromString(toMusicXml(s, title, 'Violin'), 'text/xml');
const durations = (bar: Element) =>
  [...bar.querySelectorAll('duration')].reduce((sum, d) => sum + Number(d.textContent), 0);

test('fills every bar exactly', () => {
  const doc = parse(
    score(
      [
        { start: 2 * S, length: 7 * S, midi: 67 },
        { start: 13 * S, length: 8 * S, midi: 69 },
      ],
      { measures: 2 },
    ),
  );
  const bars = [...doc.querySelectorAll('measure')];
  expect(bars).toHaveLength(2);
  for (const bar of bars) expect(durations(bar)).toBe(16 * S);
});

test('ties a note across the bar line', () => {
  const doc = parse(score([{ start: 12 * S, length: 8 * S, midi: 67 }], { measures: 2 }));
  const pitched = [...doc.querySelectorAll('note')].filter((n) => n.querySelector('pitch'));
  expect(pitched).toHaveLength(2);
  expect(pitched[0].querySelector('tie')?.getAttribute('type')).toBe('start');
  expect(pitched[1].querySelector('tie')?.getAttribute('type')).toBe('stop');
});

test('writes three beats in a bar', () => {
  const doc = parse(
    score([{ start: 0, length: 12 * S, midi: 67 }], { meters: [{ measure: 0, beats: 3, beatType: 4 }] }),
  );
  expect(doc.querySelector('beats')?.textContent).toBe('3');
  expect(durations(doc.querySelector('measure')!)).toBe(12 * S);
});

test('spells black notes with flats in flat keys', () => {
  const doc = parse(
    score([{ start: 0, length: 16 * S, midi: 70 }], { key: { tonic: 5, minor: false, fifths: -1, scale: [] } }),
  );
  expect(doc.querySelector('step')?.textContent).toBe('B');
  expect(doc.querySelector('alter')?.textContent).toBe('-1');
});

test('escapes the song title', () => {
  expect(parse(score([]), 'Salt & <Light>').querySelector('work-title')?.textContent).toBe('Salt & <Light>');
});

const first = (doc: Document) => doc.querySelector('note')!;

test('writes the symbols on a note', () => {
  const doc = parse(
    score([
      {
        start: 0,
        length: 4 * S,
        midi: 67,
        marks: ['hold', 'breath', 'staccato', 'tenuto', 'accent', 'up-bow', 'trill', 'pizz'],
        finger: 3,
        loudness: 'mf',
      },
      { start: 4 * S, length: 4 * S, midi: 67, marks: ['break', 'down-bow', 'arco'], finger: 0 },
    ]),
  );
  for (const name of ['fermata', 'breath-mark', 'staccato', 'tenuto', 'accent', 'up-bow', 'trill-mark'])
    expect(first(doc).querySelector(name), name).not.toBeNull();
  expect(first(doc).querySelector('fingering')?.textContent).toBe('3');
  const second = doc.querySelectorAll('note')[1];
  for (const name of ['caesura', 'down-bow', 'open-string']) expect(second.querySelector(name), name).not.toBeNull();
  expect([...doc.querySelectorAll('words')].map((w) => w.textContent)).toEqual(['pizz.', 'arco']);
  expect(doc.querySelector('dynamics mf')).not.toBeNull();
});

test('puts a hold at the end of a note that crosses the bar line, and its bowing at the start', () => {
  const doc = parse(score([{ start: 12 * S, length: 8 * S, midi: 67, marks: ['hold', 'up-bow'] }], { measures: 2 }));
  const pieces = [...doc.querySelectorAll('note')].filter((n) => n.querySelector('pitch'));
  expect(pieces.map((p) => [Boolean(p.querySelector('up-bow')), Boolean(p.querySelector('fermata'))])).toEqual([
    [true, false],
    [false, true],
  ]);
});

test('keeps placed rests and their holds', () => {
  const doc = parse(score([], { rests: [{ start: 0, length: 4 * S, marks: ['hold'] }] }));
  expect(first(doc).querySelector('rest')).not.toBeNull();
  expect(first(doc).querySelector('duration')?.textContent).toBe(String(4 * S));
  expect(first(doc).querySelector('fermata')).not.toBeNull();
});

test('ties neighbouring notes on request', () => {
  const doc = parse(
    score([
      { start: 0, length: 4 * S, midi: 67, tied: true },
      { start: 4 * S, length: 4 * S, midi: 67 },
    ]),
  );
  expect([...doc.querySelectorAll('tied')].map((t) => t.getAttribute('type'))).toEqual(['start', 'stop']);
});

test('numbers slurs that overlap, and ends hairpins after their last note', () => {
  const doc = parse(
    score([
      { start: 0, length: 4 * S, midi: 67, spans: { slur: 8 * S, crescendo: 4 * S } },
      { start: 4 * S, length: 4 * S, midi: 69, spans: { slur: 12 * S } },
      { start: 8 * S, length: 4 * S, midi: 71 },
      { start: 12 * S, length: 4 * S, midi: 72 },
    ]),
  );
  const slurs = [...doc.querySelectorAll('slur')].map((s) => `${s.getAttribute('type')} ${s.getAttribute('number')}`);
  expect(slurs).toEqual(['start 1', 'start 2', 'stop 1', 'stop 2']);
  const order = [...doc.querySelector('measure')!.children].map(
    (e) => e.querySelector('wedge')?.getAttribute('type') ?? e.tagName,
  );
  expect(order.slice(2, -1)).toEqual(['crescendo', 'note', 'note', 'stop', 'note', 'note']);
});

test('spells a note the way it was changed', () => {
  const doc = parse(score([{ start: 0, length: 16 * S, midi: 70, alter: -1 }]));
  expect(doc.querySelector('step')?.textContent).toBe('B');
});

test('writes repeats, endings and bar lines', () => {
  const doc = parse(
    score([], {
      measures: 5,
      signs: { 0: ['repeat-start'], 1: ['ending-1'], 2: ['ending-1', 'repeat-end'], 3: ['ending-2', 'double-bar'] },
    }),
  );
  const bars = [...doc.querySelectorAll('measure')].map((m) =>
    [...m.querySelectorAll('barline > *')].map(
      (e) =>
        `${e.parentElement!.getAttribute('location')} ${e.getAttribute('direction') ?? e.getAttribute('type') ?? e.textContent}`,
    ),
  );
  expect(bars).toEqual([
    ['left heavy-light', 'left forward'],
    ['left start'],
    ['right light-heavy', 'right stop', 'right backward'],
    ['left start', 'right light-light', 'right stop'],
    ['right light-heavy'],
  ]);
});

test('writes signs before a measure and jumps after it', () => {
  const doc = parse(score([{ start: 0, length: 16 * S, midi: 67 }], { signs: { 0: ['segno', 'ds-al-coda'] } }));
  const order = [...doc.querySelector('measure')!.children].map(
    (e) => e.querySelector('segno, words')?.outerHTML.replace(/ xmlns="[^"]*"/, '') ?? e.tagName,
  );
  expect(order.slice(2)).toEqual(['<segno/>', 'note', '<words font-style="italic">D.S. al Coda</words>', 'barline']);
  expect(doc.querySelector('sound[dalsegno]')).not.toBeNull();
});

test('writes a time signature where the meter changes', () => {
  const doc = parse(
    score([], {
      measures: 3,
      meters: [
        { measure: 0, beats: 4, beatType: 4 },
        { measure: 2, beats: 3, beatType: 8 },
      ],
    }),
  );
  const bars = [...doc.querySelectorAll('measure')];
  expect(bars.map((bar) => bar.querySelector('time beats')?.textContent ?? '')).toEqual(['4', '', '3']);
  expect(bars[2].querySelector('time beat-type')?.textContent).toBe('8');
  expect(bars.map(durations)).toEqual([16 * S, 16 * S, 6 * S]);
});

test('writes tuplets with brackets', () => {
  const doc = parse(
    score(
      [
        { start: 0, length: 320, midi: 67 },
        { start: 320, length: 320, midi: 69 },
        { start: 640, length: 320, midi: 71 },
      ],
      { tuplets: [{ start: 0, end: 960, actual: 3, normal: 2 }] },
    ),
  );
  const notes = [...doc.querySelectorAll('note')].slice(0, 3);
  expect(notes.map((n) => n.querySelector('type')?.textContent)).toEqual(['eighth', 'eighth', 'eighth']);
  expect(notes.map((n) => n.querySelector('duration')?.textContent)).toEqual(['320', '320', '320']);
  expect(notes.every((n) => n.querySelector('time-modification actual-notes')?.textContent === '3')).toBe(true);
  expect(notes.map((n) => n.querySelector('tuplet')?.getAttribute('type') ?? '')).toEqual(['start', '', 'stop']);
  expect(durations(doc.querySelector('measure')!)).toBe(16 * S);
});

test('writes grace notes before their note', () => {
  const doc = parse(score([{ start: 0, length: 16 * S, midi: 67, graces: [{ midi: 69 }, { midi: 71, slash: true }] }]));
  const notes = [...doc.querySelectorAll('note')];
  expect(
    notes.map((n) =>
      n.querySelector('grace')
        ? `grace${n.querySelector('grace')!.getAttribute('slash') === 'yes' ? '/' : ''}`
        : 'note',
    ),
  ).toEqual(['grace', 'grace/', 'note']);
  expect(notes.slice(0, 2).every((n) => !n.querySelector('duration'))).toBe(true);
});

// The round trip is tested with the reader, in readMusicXml.test.ts.
