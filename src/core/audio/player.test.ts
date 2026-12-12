import { afterEach, expect, test, vi } from 'vitest';
import { fakeAudio } from '@/test/fakeAudio';
import { lazyTrack, Player } from './player';

const track = { channels: [new Float32Array(10)], sampleRate: 10 };
const setUp = () => {
  const audio = fakeAudio();
  const player = new Player({ violin: track, backing: track }, 10);
  player.setLevels({ violin: 1, backing: 0.5 });
  return { audio, player };
};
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

test('ignores the error some browsers give when closed while the sound is starting', async () => {
  const { player } = setUp();
  let refuse = (_: Error) => {};
  vi.stubGlobal(
    'AudioContext',
    class {
      resume = () => new Promise((_, reject) => (refuse = reject));
      close = async () => refuse(new Error('Closed before resume completed'));
    },
  );
  const starting = player.play();
  player.close();
  await expect(starting).resolves.toBeUndefined();
});

test('reports a sound that cannot start', async () => {
  const { player } = setUp();
  vi.stubGlobal(
    'AudioContext',
    class {
      resume = () => Promise.reject(new Error('No sound'));
    },
  );
  await expect(player.play()).rejects.toThrow('No sound');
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

test('loads a track only once it is heard, then joins in at the right place', async () => {
  const { audio } = setUp();
  const load = vi.fn(() => [new Float32Array(10)]);
  const player = new Player({ violin: track, backing: lazyTrack(10, load) }, 10);
  player.setLevels({ violin: 1 });
  await player.play();
  expect(audio.sounding).toHaveLength(1);
  expect(load).not.toHaveBeenCalled();

  audio.now = 4.05;
  player.setLevels({ violin: 1, backing: 0.5 });
  expect(load).toHaveBeenCalledOnce();
  expect(audio.sounding).toHaveLength(2);
  expect(audio.sounding[1].offset - (audio.sounding[1].at - audio.sounding[0].at)).toBeCloseTo(0);

  // Silent again, but still in step.
  player.setLevels({ violin: 1, backing: 0 });
  player.setLevels({ violin: 1, backing: 0.5 });
  expect(audio.gains.map((g) => g.level)).toEqual([1, 0.5]);
  expect(audio.sounding).toHaveLength(2);
  expect(load).toHaveBeenCalledOnce();
});

test('plays as music on an iPhone, so silent mode does not mute it', async () => {
  const { player } = setUp();
  const audioSession = { type: 'auto' };
  vi.stubGlobal('navigator', { audioSession });
  const types: string[] = [];
  const Context = AudioContext;
  vi.stubGlobal(
    'AudioContext',
    class extends Context {
      constructor() {
        super();
        types.push(audioSession.type);
      }
    },
  );
  await player.play();
  expect(types).toEqual(['playback']);
});
