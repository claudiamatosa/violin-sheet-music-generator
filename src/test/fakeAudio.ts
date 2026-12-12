import { vi } from 'vitest';

/** jsdom has no Web Audio. This records what would be heard, on a clock the test moves. */
export function fakeAudio() {
  /** What each node is connected to. */
  const wires = new Map<object, object>();
  const started: object[] = [];
  /** Every node can be connected, and has a name for the path of a sound. */
  class Node {
    kind = '';
    connect(to: object) {
      wires.set(this, to);
    }
  }
  const audio = {
    now: 0,
    sources: [] as { at: number; offset: number; stopped: boolean; loop?: [number, number] }[],
    /** The samples of every buffer that was made, for each channel. */
    buffers: [] as Float32Array[][],
    gains: [] as { level: number }[],
    /** The tone filters, in decibels. */
    filters: [] as { strength: number }[],
    closed: false,
    /** What the sound of each source goes through, in the order they were started. */
    get paths() {
      return started.map((source) => {
        const path: string[] = [];
        for (let node = wires.get(source); node; node = wires.get(node)) path.push((node as Node).kind);
        return path;
      });
    },
    get sounding() {
      return audio.sources.filter((s) => !s.stopped);
    },
  };
  vi.stubGlobal(
    'AudioContext',
    class {
      destination = { kind: 'speakers' };
      get currentTime() {
        return audio.now;
      }
      resume = async () => {};
      close = async () => {
        audio.closed = true;
      };
    },
  );
  vi.stubGlobal(
    'AudioBuffer',
    class {
      sides: Float32Array[] = [];
      constructor() {
        audio.buffers.push(this.sides);
      }
      copyToChannel(side: Float32Array, channel: number) {
        this.sides[channel] = side;
      }
    },
  );
  vi.stubGlobal(
    'AudioBufferSourceNode',
    class extends Node {
      record: (typeof audio.sources)[number] = { at: 0, offset: 0, stopped: false };
      constructor(_context: unknown, options: AudioBufferSourceOptions) {
        super();
        if (options.loop) this.record.loop = [options.loopStart!, options.loopEnd!];
      }
      start(at: number, offset: number) {
        Object.assign(this.record, { at, offset });
        audio.sources.push(this.record);
        started.push(this);
      }
      stop() {
        this.record.stopped = true;
      }
    },
  );
  vi.stubGlobal(
    'GainNode',
    class extends Node {
      kind = 'level';
      record: { level: number };
      gain = {
        setTargetAtTime: (level: number) => {
          this.record.level = level;
        },
      };
      constructor(_context: unknown, options: { gain: number }) {
        super();
        this.record = { level: options.gain };
        audio.gains.push(this.record);
      }
    },
  );
  vi.stubGlobal(
    'BiquadFilterNode',
    class extends Node {
      kind = 'tone';
      record: { strength: number };
      gain = {
        setTargetAtTime: (strength: number) => {
          this.record.strength = strength;
        },
      };
      constructor(_context: unknown, options: { gain: number }) {
        super();
        this.record = { strength: options.gain };
        audio.filters.push(this.record);
      }
    },
  );
  vi.stubGlobal(
    'DynamicsCompressorNode',
    class extends Node {
      kind = 'limit';
    },
  );
  return audio;
}
