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
