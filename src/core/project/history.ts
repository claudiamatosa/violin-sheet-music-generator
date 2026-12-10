import type { Score } from '@/core/score/types';

interface ScoreVersion extends Pick<Score, 'notes' | 'rests' | 'signs' | 'tuplets'> {
  /** How many changes led here from the generated score. */
  changes: number;
}

/** Steps through changes to one score. `null` stands for the score as it was generated. */
export interface ScoreHistory {
  past: (ScoreVersion | null)[];
  present: ScoreVersion | null;
  future: (ScoreVersion | null)[];
}

const MOST_STEPS = 100;
export const NO_HISTORY: ScoreHistory = { past: [], present: null, future: [] };

export const changeCount = (history?: ScoreHistory) => history?.present?.changes ?? 0;

export function applyHistory(generated: Score, history?: ScoreHistory): Score {
  if (!history?.present) return generated;
  const { notes, rests, signs, tuplets } = history.present;
  return { ...generated, notes, rests, signs, tuplets };
}

const step = (history: ScoreHistory, present: ScoreVersion | null): ScoreHistory => ({
  past: [...history.past, history.present].slice(-MOST_STEPS),
  present,
  future: [],
});

export const record = (history = NO_HISTORY, { notes, rests, signs, tuplets }: Score) =>
  step(history, { notes, rests, signs, ...(tuplets && { tuplets }), changes: changeCount(history) + 1 });

export const reset = (history = NO_HISTORY) => (history.present ? step(history, null) : history);

export function undo(history = NO_HISTORY): ScoreHistory {
  if (!history.past.length) return history;
  const { past, present, future } = history;
  return { past: past.slice(0, -1), present: past.at(-1)!, future: [present, ...future] };
}

export function redo(history = NO_HISTORY): ScoreHistory {
  if (!history.future.length) return history;
  const { past, present, future } = history;
  return { past: [...past, present], present: future[0], future: future.slice(1) };
}
