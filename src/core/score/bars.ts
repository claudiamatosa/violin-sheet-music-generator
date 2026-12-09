import { TICKS_PER_QUARTER, WHOLE } from './ticks';
import type { Meter, Score } from './types';

type Meters = Pick<Score, 'meters'>;

/** The time signature a measure is in. Measures count from 0. */
export const meterAt = ({ meters }: Meters, measure: number): Meter =>
  meters.findLast((m) => m.measure <= measure) ?? meters[0];

export const barLength = ({ beats, beatType }: Pick<Meter, 'beats' | 'beatType'>) => (beats * WHOLE) / beatType;

/** Where a measure begins, in ticks. Measure `measures` is the end of the score. */
export function barStart({ meters }: Meters, measure: number) {
  let start = 0;
  meters.forEach((meter, i) => {
    const until = Math.min(measure, meters[i + 1]?.measure ?? Infinity);
    if (until > meter.measure) start += (until - meter.measure) * barLength(meter);
  });
  return start;
}

export const totalLength = (score: Pick<Score, 'meters' | 'measures'>) => barStart(score, score.measures);

/** The measure a position falls in, or the last one for positions after the end. */
export function measureAt(score: Pick<Score, 'meters' | 'measures'>, position: number) {
  let measure = 0;
  while (measure < score.measures - 1 && barStart(score, measure + 1) <= position) measure++;
  return measure;
}

/** 6/8, 9/8 and 12/8 are felt in dotted quarters. */
const isCompound = ({ beats, beatType }: Pick<Meter, 'beats' | 'beatType'>) =>
  beatType >= 8 && beats % 3 === 0 && beats > 3;

/** How far apart the metronome's clicks are in a meter, in ticks. */
export const clickLength = (meter: Pick<Meter, 'beats' | 'beatType'>) =>
  isCompound(meter) ? (3 * WHOLE) / meter.beatType : WHOLE / meter.beatType;

/** Quarter notes in a bar of the first time signature, where one number has to stand for the whole score. */
export const firstBeatsPerBar = (score: Meters) => barLength(score.meters[0]) / TICKS_PER_QUARTER;
