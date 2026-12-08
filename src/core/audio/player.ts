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

/** Plays several tracks in step, so each can be faded in or out without stopping. */
export class Player {
  private context?: AudioContext;
  private buffers = new Map<string, AudioBuffer>();
  private gains = new Map<string, GainNode>();
  private sources: AudioBufferSourceNode[] = [];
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
  }

  async play() {
    this.wanted = true;
    this.context ??= new AudioContext();
    const { context } = this;
    await context.resume();
    if (this.playing || !this.wanted) return;
    if (this.offset >= this.duration - 0.05) this.offset = 0;
    this.startedAt = context.currentTime + 0.05;
    for (const name of Object.keys(this.tracks)) {
      const source = new AudioBufferSourceNode(context, { buffer: this.buffer(name) });
      source.connect(this.gain(name));
      source.start(this.startedAt, this.offset);
      this.sources.push(source);
    }
    this.playing = true;
  }

  pause() {
    this.wanted = false;
    this.offset = this.position;
    this.playing = false;
    for (const source of this.sources) source.stop();
    this.sources = [];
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
