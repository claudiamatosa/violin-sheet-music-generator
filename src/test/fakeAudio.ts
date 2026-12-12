import { vi } from 'vitest';

/** jsdom has no Web Audio. This records what would be heard, on a clock the test moves. */
export function fakeAudio() {
  const audio = {
    now: 0,
    sources: [] as { at: number; offset: number; stopped: boolean; loop?: [number, number] }[],
    /** The samples of every buffer that was made, for each channel. */
    buffers: [] as Float32Array[][],
    gains: [] as { level: number }[],
    /** The tone filters, in decibels. */
    filters: [] as { strength: number }[],
    closed: false,
    get sounding() {
      return audio.sources.filter((s) => !s.stopped);
    },
  };
  vi.stubGlobal(
    'AudioContext',
    class {
      destination = {};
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
    class {
      record: (typeof audio.sources)[number] = { at: 0, offset: 0, stopped: false };
      constructor(_context: unknown, options: AudioBufferSourceOptions) {
        if (options.loop) this.record.loop = [options.loopStart!, options.loopEnd!];
      }
      connect() {}
      start(at: number, offset: number) {
        Object.assign(this.record, { at, offset });
        audio.sources.push(this.record);
      }
      stop() {
        this.record.stopped = true;
      }
    },
  );
  vi.stubGlobal(
    'GainNode',
    class {
      record: { level: number };
      gain = {
        setTargetAtTime: (level: number) => {
          this.record.level = level;
        },
      };
      constructor(_context: unknown, options: { gain: number }) {
        this.record = { level: options.gain };
        audio.gains.push(this.record);
      }
      connect() {}
    },
  );
  vi.stubGlobal(
    'BiquadFilterNode',
    class {
      record: { strength: number };
      gain = {
        setTargetAtTime: (strength: number) => {
          this.record.strength = strength;
        },
      };
      constructor(_context: unknown, options: { gain: number }) {
        this.record = { strength: options.gain };
        audio.filters.push(this.record);
      }
      connect() {}
    },
  );
  return audio;
}
