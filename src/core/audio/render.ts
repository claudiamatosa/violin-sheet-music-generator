import { secondsAt } from '@/core/score/rhythm';
import type { BeatGrid, WrittenNote } from '@/core/score/types';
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
export function renderViolin(notes: WrittenNote[], grid: BeatGrid, duration: number, rate: number) {
  const out = new Float32Array(Math.ceil(duration * rate));
  for (const note of notes) {
    const from = Math.max(0, Math.round(secondsAt(grid, note.start) * rate));
    const to = Math.min(out.length, Math.round(secondsAt(grid, note.start + note.length) * rate));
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

export function renderMetronome(grid: BeatGrid, duration: number, rate: number) {
  const out = new Float32Array(Math.ceil(duration * rate));
  grid.beats.forEach((time, beat) => {
    if (time < 0) return;
    const first = beat % grid.beatsPerBar === 0;
    const from = Math.round(time * rate);
    for (let i = 0; i < rate * 0.05 && from + i < out.length; i++) {
      const t = i / rate;
      out[from + i] = (first ? 0.6 : 0.35) * Math.sin(2 * Math.PI * (first ? 1760 : 1175) * t) * Math.exp(-t * 90);
    }
  });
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
