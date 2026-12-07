import { afterEach, expect, test, vi } from 'vitest';
import { fakeAudio } from '@/test/fakeAudio';
import { Player } from './player';

const track = { channels: [new Float32Array(10)], sampleRate: 10 };
const setUp = () => ({ audio: fakeAudio(), player: new Player({ violin: track, backing: track }, 10) });
afterEach(() => vi.unstubAllGlobals());

test('starts every track together', async () => {
  const { audio, player } = setUp();
  await player.play();
  expect(audio.sounding).toHaveLength(2);
  expect(audio.sources[0]).toEqual(audio.sources[1]);
});

test('pauses and carries on from the same place', async () => {
  const { audio, player } = setUp();
  await player.play();
  audio.now = 3.05;
  player.pause();
  expect(player.position).toBeCloseTo(3);
  expect(audio.sounding).toHaveLength(0);
  audio.now = 60;
  expect(player.position).toBeCloseTo(3);
  await player.play();
  expect(audio.sounding[0].offset).toBeCloseTo(3);
});

test('stays silent when paused before the sound has started', async () => {
  const { audio, player } = setUp();
  const starting = player.play();
  player.pause();
  await starting;
  expect(player.playing).toBe(false);
  expect(audio.sounding).toHaveLength(0);
});

test('can be closed before the sound has started', async () => {
  const { audio, player } = setUp();
  const starting = player.play();
  player.close();
  await expect(starting).resolves.toBeUndefined();
  expect(audio.sounding).toHaveLength(0);
});

test('does not start twice', async () => {
  const { audio, player } = setUp();
  await Promise.all([player.play(), player.play()]);
  expect(audio.sounding).toHaveLength(2);
});

test('keeps playing after moving to another place', async () => {
  const { audio, player } = setUp();
  await player.play();
  player.seek(7);
  await vi.waitFor(() => expect(audio.sounding).toHaveLength(2));
  expect(audio.sounding[0].offset).toBe(7);
});

test('stays within the song', () => {
  const { player } = setUp();
  player.seek(-5);
  expect(player.position).toBe(0);
  player.seek(50);
  expect(player.position).toBe(10);
});

test('starts again from the beginning after the end', async () => {
  const { audio, player } = setUp();
  player.seek(10);
  await player.play();
  expect(audio.sounding[0].offset).toBe(0);
});

test('fades tracks in and out without stopping', async () => {
  const { audio, player } = setUp();
  player.setLevels({ violin: 1 });
  await player.play();
  expect(audio.gains.map((g) => g.level)).toEqual([1, 0]);
  player.setLevels({ backing: 0.5 });
  expect(audio.gains.map((g) => g.level)).toEqual([0, 0.5]);
  expect(audio.sounding).toHaveLength(2);
});
