import { expect, test } from 'vitest';
import { toMusicXml } from './musicxml';
import type { Score } from './types';

const score = (notes: Score['notes'], extra: Partial<Score> = {}): Score => ({
  notes,
  key: { tonic: 0, minor: false, fifths: 0, scale: [0, 2, 4, 5, 7, 9, 11] },
  beatsPerBar: 4,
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
        { start: 2, length: 7, midi: 67 },
        { start: 13, length: 8, midi: 69 },
      ],
      { measures: 2 },
    ),
  );
  const bars = [...doc.querySelectorAll('measure')];
  expect(bars).toHaveLength(2);
  for (const bar of bars) expect(durations(bar)).toBe(16);
});

test('ties a note across the bar line', () => {
  const doc = parse(score([{ start: 12, length: 8, midi: 67 }], { measures: 2 }));
  const pitched = [...doc.querySelectorAll('note')].filter((n) => n.querySelector('pitch'));
  expect(pitched).toHaveLength(2);
  expect(pitched[0].querySelector('tie')?.getAttribute('type')).toBe('start');
  expect(pitched[1].querySelector('tie')?.getAttribute('type')).toBe('stop');
});

test('writes three beats in a bar', () => {
  const doc = parse(score([{ start: 0, length: 12, midi: 67 }], { beatsPerBar: 3 }));
  expect(doc.querySelector('beats')?.textContent).toBe('3');
  expect(durations(doc.querySelector('measure')!)).toBe(12);
});

test('spells black notes with flats in flat keys', () => {
  const doc = parse(
    score([{ start: 0, length: 16, midi: 70 }], { key: { tonic: 5, minor: false, fifths: -1, scale: [] } }),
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
        length: 4,
        midi: 67,
        marks: ['hold', 'breath', 'staccato', 'tenuto', 'accent', 'up-bow', 'trill', 'pizz'],
        finger: 3,
        loudness: 'mf',
      },
      { start: 4, length: 4, midi: 67, marks: ['break', 'down-bow', 'arco'], finger: 0 },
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
  const doc = parse(score([{ start: 12, length: 8, midi: 67, marks: ['hold', 'up-bow'] }], { measures: 2 }));
  const pieces = [...doc.querySelectorAll('note')].filter((n) => n.querySelector('pitch'));
  expect(pieces.map((p) => [Boolean(p.querySelector('up-bow')), Boolean(p.querySelector('fermata'))])).toEqual([
    [true, false],
    [false, true],
  ]);
});

test('keeps placed rests and their holds', () => {
  const doc = parse(score([], { rests: [{ start: 0, length: 4, marks: ['hold'] }] }));
  expect(first(doc).querySelector('rest')).not.toBeNull();
  expect(first(doc).querySelector('duration')?.textContent).toBe('4');
  expect(first(doc).querySelector('fermata')).not.toBeNull();
});

test('ties neighbouring notes on request', () => {
  const doc = parse(
    score([
      { start: 0, length: 4, midi: 67, tied: true },
      { start: 4, length: 4, midi: 67 },
    ]),
  );
  expect([...doc.querySelectorAll('tied')].map((t) => t.getAttribute('type'))).toEqual(['start', 'stop']);
});

test('numbers slurs that overlap, and ends hairpins after their last note', () => {
  const doc = parse(
    score([
      { start: 0, length: 4, midi: 67, spans: { slur: 8, crescendo: 4 } },
      { start: 4, length: 4, midi: 69, spans: { slur: 12 } },
      { start: 8, length: 4, midi: 71 },
      { start: 12, length: 4, midi: 72 },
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
  const doc = parse(score([{ start: 0, length: 16, midi: 70, alter: -1 }]));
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
  const doc = parse(score([{ start: 0, length: 16, midi: 67 }], { signs: { 0: ['segno', 'ds-al-coda'] } }));
  const order = [...doc.querySelector('measure')!.children].map(
    (e) => e.querySelector('segno, words')?.outerHTML.replace(/ xmlns="[^"]*"/, '') ?? e.tagName,
  );
  expect(order.slice(2)).toEqual(['<segno/>', 'note', '<words font-style="italic">D.S. al Coda</words>', 'barline']);
  expect(doc.querySelector('sound[dalsegno]')).not.toBeNull();
});
