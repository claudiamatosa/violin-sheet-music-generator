import type { Click, TimedNote } from '@/core/score/performance';
import type { Stereo } from './types';

const CYCLE = 4096;
const cycles: Float32Array[] = [];

/** One turn of the string's wave, worked out once. Adding up every harmonic for every sample is slow. */
function cycleOf(harmonics: number) {
  cycles[harmonics] ??= Float32Array.from({ length: CYCLE + 1 }, (_, i) => {
    let sample = 0;
    for (let h = 1; h <= harmonics; h++) sample += Math.sin((h * 2 * Math.PI * i) / CYCLE) / h ** 1.2;
    return sample;
  });
  return cycles[harmonics];
}

/** A simple bowed tone: a softened sawtooth with vibrato that arrives after the attack. */
export function renderViolin(notes: TimedNote[], duration: number, rate: number) {
  const out = new Float32Array(Math.ceil(duration * rate));
  for (const note of notes) {
    const from = Math.max(0, Math.round(note.start * rate));
    const to = Math.min(out.length, Math.round(note.end * rate));
    const pitch = 440 * 2 ** ((note.midi - 69) / 12);
    const harmonics = Math.min(8, Math.floor((rate * 0.45) / pitch));
    const cycle = cycleOf(harmonics);
    const fade = rate * 0.03;
    let phase = 0;
    for (let i = from; i < to; i++) {
      const t = (i - from) / rate;
      const vibrato = 1 + 0.004 * Math.sin(2 * Math.PI * 5.5 * t) * Math.min(1, t * 3);
      phase = (phase + (CYCLE * pitch * vibrato) / rate) % CYCLE;
      const at = Math.floor(phase);
      const sample = cycle[at] + (phase - at) * (cycle[at + 1] - cycle[at]);
      out[i] = 0.18 * sample * Math.min(1, (i - from) / fade, (to - i) / fade);
    }
  }
  return out;
}

/** How long a piano note rings on after its key is let go, in seconds. */
const PIANO_RELEASE = 0.15;
const PIANO_HARMONICS = [1, 0.5, 0.25, 0.12];

/** A simple struck string: a few harmonics that fade from the start, then stop after the note's end. */
export function renderPiano(notes: TimedNote[], duration: number, rate: number) {
  const out = new Float32Array(Math.ceil(duration * rate));
  for (const note of notes) {
    const from = Math.max(0, Math.round(note.start * rate));
    const release = Math.round(note.end * rate);
    const to = Math.min(out.length, release + Math.round(PIANO_RELEASE * rate));
    const pitch = 440 * 2 ** ((note.midi - 69) / 12);
    const harmonics = PIANO_HARMONICS.filter((_, h) => pitch * (h + 1) < rate * 0.45);
    for (let i = from; i < to; i++) {
      const t = (i - from) / rate;
      let sample = 0;
      for (const [h, weight] of harmonics.entries()) sample += weight * Math.sin(2 * Math.PI * pitch * (h + 1) * t);
      const attack = Math.min(1, t * 400);
      const fade = i < release ? 1 : 1 - (i - release) / (to - release);
      out[i] += 0.2 * sample * attack * Math.exp(-t * 2.5) * fade;
    }
  }
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  if (peak > 0.9) for (let i = 0; i < out.length; i++) out[i] *= 0.9 / peak;
  return out;
}

export function renderMetronome(clicks: Click[], duration: number, rate: number) {
  const out = new Float32Array(Math.ceil(duration * rate));
  for (const { time, strong } of clicks) {
    const from = Math.round(time * rate);
    for (let i = 0; i < rate * 0.05 && from + i < out.length; i++) {
      const t = i / rate;
      out[from + i] = (strong ? 0.6 : 0.35) * Math.sin(2 * Math.PI * (strong ? 1760 : 1175) * t) * Math.exp(-t * 90);
    }
  }
  return out;
}

/** Adds a mono track to both sides, lowering the result only if it would clip. */
export function mixStereo(base: Stereo, mono: Float32Array): Stereo {
  let peak = 1;
  const add = (side: Float32Array) =>
    side.map((v, i) => {
      const sum = v + (mono[i] ?? 0);
      peak = Math.max(peak, Math.abs(sum));
      return sum;
    });
  const left = add(base.left);
  const right = add(base.right);
  return peak === 1 ? { left, right } : { left: left.map((v) => v / peak), right: right.map((v) => v / peak) };
}
