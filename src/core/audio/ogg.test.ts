import { expect, test } from 'vitest';
import { opusHeader, readOgg, writeOgg } from './ogg';

/** A packet of one 20 ms frame, with a body of any length. */
const packet = (length: number, fill = 1) => new Uint8Array(length).fill(fill).fill(0xfc, 0, 1);
const PRE_SKIP = 312;
const header = opusHeader(PRE_SKIP);
const write = (packets: Uint8Array[], frames = packets.length * 960 - PRE_SKIP) =>
  new Uint8Array(writeOgg(packets, header, frames));

test('puts packets in and takes the same ones out', () => {
  // Around the sizes where Ogg splits a packet: multiples of 255, and more than fits on one page.
  const packets = [1, 254, 255, 256, 510, 1275, 70_000, 3].map((length, i) => packet(length, i + 1));
  const read = readOgg(write(packets));
  expect(read.packets.map((p) => [...p])).toEqual(packets.map((p) => [...p]));
  expect(read.seconds).toBeCloseTo((8 * 960 - PRE_SKIP) / 48_000);
});

test('keeps a long recording in order', () => {
  const packets = Array.from({ length: 2000 }, (_, i) => packet(300 + (i % 200), i % 256));
  const read = readOgg(write(packets));
  expect(read.packets).toHaveLength(2000);
  expect(read.packets[1999]).toEqual(packets[1999]);
  expect(read.seconds).toBeCloseTo(40, 1);
});

test('leaves out packets after the end', () => {
  const packets = Array.from({ length: 10 }, () => packet(10));
  expect(readOgg(write(packets, 960)).packets).toHaveLength(2);
});

test('counts the length from the packets', () => {
  // 120 ms in one packet: code 3, six frames of 20 ms. And 2.5 ms: the shortest.
  const long = new Uint8Array([0xff, 6, 0, 0]);
  const short = new Uint8Array([0xe0, 0]);
  expect(readOgg(write([long, short], 5880 - PRE_SKIP)).seconds).toBeCloseTo((5880 - PRE_SKIP) / 48_000);
});

test('refuses a file that claims another length than its packets have', () => {
  const packets = Array.from({ length: 100 }, () => packet(10));
  expect(() => readOgg(write(packets, 200 * 960))).toThrow('length');
});

test('refuses anything broken, cut off or not its own', () => {
  const good = write(Array.from({ length: 100 }, (_, i) => packet(50, i)));
  expect(() => readOgg(good)).not.toThrow();
  const flipped = good.slice();
  flipped[flipped.length - 5] ^= 1;
  for (const [why, bytes] of [
    ['checksum', flipped],
    ['cut off', good.slice(0, -20)],
    ['missing its last page', good.slice(0, 47 + 44)],
    ['extra bytes', new Uint8Array([...good, 1])],
    ['twice', new Uint8Array([...good, ...good])],
    ['empty', new Uint8Array()],
    ['not Ogg', new TextEncoder().encode('RIFF....WAVE')],
  ] as const)
    expect(() => readOgg(bytes), why).toThrow();
  expect(() => writeOgg([], header, 100)).toThrow();
});
