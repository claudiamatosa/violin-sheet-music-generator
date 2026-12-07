import { vi } from 'vitest';

/** jsdom has no Web Audio. This records what would be heard, on a clock the test moves. */
export function fakeAudio() {
  const audio = {
    now: 0,
    sources: [] as { at: number; offset: number; stopped: boolean }[],
    gains: [] as { level: number }[],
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
      copyToChannel() {}
    },
  );
  vi.stubGlobal(
    'AudioBufferSourceNode',
    class {
      record = { at: 0, offset: 0, stopped: false };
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
  return audio;
}
