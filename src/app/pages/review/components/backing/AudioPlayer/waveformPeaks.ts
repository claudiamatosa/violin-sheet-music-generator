export const BARS = 72;

export function waveformPeaks(samples: Float32Array, bars = BARS) {
  const size = Math.max(1, Math.floor(samples.length / bars));
  const peaks = Array.from({ length: bars }, (_, b) => {
    let peak = 0;
    for (let i = b * size; i < (b + 1) * size; i += 16) peak = Math.max(peak, Math.abs(samples[i] ?? 0));
    return peak;
  });
  const loudest = Math.max(...peaks) || 1;
  return peaks.map((p) => p / loudest);
}
