import type { Cut } from '@/core/score/performance';
import { SAMPLE_RATE, type Stereo } from './types';

/** Long enough to hide the click where two stretches meet, in seconds. */
const FADE = 0.01;

/** Copies stretches of a recording into a new one. Gaps between them stay silent. */
export function arrangeAudio({ left, right }: Stereo, cuts: Cut[], duration: number): Stereo {
  const length = Math.ceil(duration * SAMPLE_RATE);
  const arrange = (side: Float32Array) => {
    const out = new Float32Array(length);
    cuts.forEach((cut, i) => {
      const at = Math.round(cut.at * SAMPLE_RATE);
      const part = side.subarray(Math.round(cut.from * SAMPLE_RATE), Math.round(cut.to * SAMPLE_RATE));
      const size = Math.min(part.length, length - at);
      out.set(part.subarray(0, size), at);
      const joins = (a?: Cut, b?: Cut) =>
        a && b && Math.abs(a.to - b.from) < 1e-6 && Math.abs(a.at + a.to - a.from - b.at) < 1e-6;
      const fade = Math.min(size >> 1, Math.round(FADE * SAMPLE_RATE));
      for (let n = 0; n < fade; n++) {
        if (i > 0 && !joins(cuts[i - 1], cut)) out[at + n] *= n / fade;
        if (i < cuts.length - 1 && !joins(cut, cuts[i + 1])) out[at + size - 1 - n] *= n / fade;
      }
    });
    return out;
  };
  return { left: arrange(left), right: arrange(right) };
}
