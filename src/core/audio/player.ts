import { StretchedSource } from './stretchedSource';

export interface Track {
  channels: Float32Array[];
  sampleRate: number;
}

/** A sound the app makes itself, such as the clicks, is made again for each speed. A recording is stretched. */
export type Playable = Track | ((speed: number) => Track);

/** Part of the song that plays again and again, in seconds. */
export interface Loop {
  from: number;
  to: number;
}

/** Shorter loops would only buzz. */
const SHORTEST_LOOP = 0.1;

/** A track that is only worked out when it is first played. */
export function lazyTrack(sampleRate: number, make: () => Float32Array[]): Track {
  let channels: Float32Array[] | undefined;
  return {
    sampleRate,
    get channels() {
      channels ??= make();
      return channels;
    },
  };
}

/** Safari's audio session, which TypeScript doesn't describe yet. */
type WithAudioSession = Navigator & { audioSession?: { type: string } };

/**
 * An iPhone in silent mode mutes Web Audio unless the page says that it plays music. This has to be said before the
 * sound starts. Other browsers have no such setting.
 */
function playAsMusic() {
  const { audioSession } = navigator as WithAudioSession;
  if (audioSession) audioSession.type = 'playback';
}

/**
 * Plays several tracks in step, so each can be faded in or out without stopping.
 * A track is only loaded once it is heard: each copy of a song takes about 75 MB.
 * Positions are in the seconds of the song at its own speed, however fast it plays.
 */
export class Player {
  private context?: AudioContext;
  private buffers = new Map<string, AudioBuffer>();
  private gains = new Map<string, GainNode>();
  private sources = new Map<string, { stop: () => void }>();
  private startedAt = 0;
  private offset = 0;
  private levels: Record<string, number> = {};
  private speed = 1;
  private loop?: Loop;
  /** Play was asked for, though the sound may still be starting. */
  private wanted = false;
  playing = false;

  constructor(
    private tracks: Record<string, Playable>,
    readonly duration: number,
  ) {}

  get position() {
    if (!this.playing || !this.context) return this.offset;
    return this.positionAt(this.context.currentTime);
  }

  private positionAt(time: number) {
    const reached = this.offset + Math.max(0, time - this.startedAt) * this.speed;
    const { loop } = this;
    if (loop && reached >= loop.to) return loop.from + ((reached - loop.from) % (loop.to - loop.from));
    return Math.min(this.duration, reached);
  }

  /** 1 is the speed of the song. */
  setSpeed(speed: number) {
    if (speed === this.speed) return;
    this.restart(() => {
      this.speed = speed;
      this.buffers.clear();
    });
  }

  /** Repeats part of the song. Playing from anywhere else starts at the beginning of that part. */
  setLoop(loop: Loop | undefined) {
    const { from, to } = loop ?? {};
    const isUsable = loop && loop.to - loop.from >= SHORTEST_LOOP;
    if (this.loop?.from === from && this.loop?.to === to) return;
    this.restart(() => {
      this.loop = isUsable ? loop : undefined;
    });
  }

  /** Makes a change that the sounds already playing can't follow. */
  private restart(change: () => void) {
    const resume = this.playing;
    if (resume) this.pause();
    change();
    if (resume) void this.play();
  }

  setLevels(levels: Record<string, number>) {
    this.levels = levels;
    for (const [name, gain] of this.gains)
      gain.gain.setTargetAtTime(levels[name] ?? 0, this.context!.currentTime, 0.02);
    if (this.playing) this.startTracks();
  }

  async play() {
    this.wanted = true;
    playAsMusic();
    this.context ??= new AudioContext();
    const { context } = this;
    try {
      await context.resume();
    } catch (error) {
      // Closing while the sound is starting is an error in some browsers, but nobody is waiting for it.
      if (this.wanted) throw error;
    }
    if (this.playing || !this.wanted) return;
    const { loop } = this;
    if (loop && (this.offset < loop.from || this.offset >= loop.to - 0.05)) this.offset = loop.from;
    else if (this.offset >= this.duration - 0.05) this.offset = 0;
    this.startTracks((when) => {
      this.startedAt = when;
    });
    this.playing = true;
  }

  pause() {
    this.wanted = false;
    this.offset = this.position;
    this.playing = false;
    for (const source of this.sources.values()) source.stop();
    this.sources.clear();
  }

  seek(seconds: number) {
    this.restart(() => {
      this.offset = Math.max(0, Math.min(this.duration, seconds));
    });
  }

  close() {
    this.pause();
    void this.context?.close();
    this.context = undefined;
    this.buffers.clear();
    this.gains.clear();
  }

  /** Starts every audible track that is not playing yet, in time with the rest. */
  private startTracks(begin?: (when: number) => void) {
    const names = Object.keys(this.tracks).filter((name) => this.levels[name] && !this.sources.has(name));
    // Preparing a track can take a moment, so the starting time is chosen afterwards.
    const starts = names.map((name) => this.prepare(name));
    const when = this.context!.currentTime + 0.05;
    begin?.(when);
    for (const [i, name] of names.entries()) this.sources.set(name, starts[i](when, this.positionAt(when)));
  }

  /** Gets a track ready, and returns how to start it. */
  private prepare(name: string): (when: number, from: number) => { stop: () => void } {
    const track = this.tracks[name];
    const { speed, loop } = this;
    if (typeof track !== 'function' && speed !== 1) {
      const { channels, sampleRate } = track;
      return (when, from) =>
        new StretchedSource(this.context!, this.gain(name), { channels, sampleRate }, { when, from, speed, loop });
    }
    const buffer = this.buffer(name);
    return (when, from) => {
      const around = loop && { loop: true, loopStart: loop.from / speed, loopEnd: loop.to / speed };
      const source = new AudioBufferSourceNode(this.context!, { buffer, ...around });
      source.connect(this.gain(name));
      source.start(when, from / speed);
      return source;
    };
  }

  private buffer(name: string) {
    let buffer = this.buffers.get(name);
    if (!buffer) {
      const track = this.tracks[name];
      const { channels, sampleRate } = typeof track === 'function' ? track(this.speed) : track;
      // As long as the song, or a repeat of all of it would come round early in this track.
      const length = Math.max(channels[0].length, Math.ceil((this.duration / this.speed) * sampleRate));
      buffer = new AudioBuffer({ numberOfChannels: channels.length, length, sampleRate });
      for (const [i, data] of channels.entries()) buffer.copyToChannel(data as Float32Array<ArrayBuffer>, i);
      this.buffers.set(name, buffer);
    }
    return buffer;
  }

  private gain(name: string) {
    let gain = this.gains.get(name);
    if (!gain) {
      gain = new GainNode(this.context!, { gain: this.levels[name] ?? 0 });
      gain.connect(this.context!.destination);
      this.gains.set(name, gain);
    }
    return gain;
  }
}
