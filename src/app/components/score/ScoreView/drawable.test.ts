import { expect, test } from 'vitest';
import { drawable } from './drawable';

test('adds a sign after each note with a break, and nowhere else', () => {
  const plain = '<note><rest/></note>';
  const broken = '<note><notations><articulations><caesura/></articulations></notations></note>';
  const result = drawable(plain + broken + plain);
  expect(result.match(/\/\/<\/words>/g)).toHaveLength(1);
  expect(result.startsWith(`${plain + broken}<direction`)).toBe(true);
  expect(result.endsWith(plain)).toBe(true);
  expect(drawable(plain)).toBe(plain);
});
