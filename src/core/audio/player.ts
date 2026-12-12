export interface Track {
  channels: Float32Array[];
  sampleRate: number;
}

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
 */
export class Player {
  private context?: AudioContext;
  private buffers = new Map<string, AudioBuffer>();
  private gains = new Map<string, GainNode>();
  private sources = new Map<string, AudioBufferSourceNode>();
  private startedAt = 0;
  private offset = 0;
  private levels: Record<string, number> = {};
  /** Play was asked for, though the sound may still be starting. */
  private wanted = false;
  playing = false;

  constructor(
    private tracks: Record<string, Track>,
    readonly duration: number,
  ) {}

  get position() {
    if (!this.playing || !this.context) return this.offset;
    return Math.min(this.duration, this.offset + Math.max(0, this.context.currentTime - this.startedAt));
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
    if (this.offset >= this.duration - 0.05) this.offset = 0;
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
    const resume = this.playing;
    if (resume) this.pause();
    this.offset = Math.max(0, Math.min(this.duration, seconds));
    if (resume) void this.play();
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
    const buffers = names.map((name) => this.buffer(name));
    const when = this.context!.currentTime + 0.05;
    begin?.(when);
    for (const [i, name] of names.entries()) {
      const source = new AudioBufferSourceNode(this.context!, { buffer: buffers[i] });
      source.connect(this.gain(name));
      source.start(when, this.offset + when - this.startedAt);
      this.sources.set(name, source);
    }
  }

  private buffer(name: string) {
    let buffer = this.buffers.get(name);
    if (!buffer) {
      const { channels, sampleRate } = this.tracks[name];
      buffer = new AudioBuffer({ numberOfChannels: channels.length, length: channels[0].length, sampleRate });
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
