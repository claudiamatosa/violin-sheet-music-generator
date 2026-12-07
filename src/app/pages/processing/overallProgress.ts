import { type Progress, STEPS, type Step } from '@/core/engine/types';

/** Roughly how much of the wait each step takes once the tools are stored. */
const SHARE: Record<Step, number> = { tools: 0.2, separate: 0.6, notes: 0.15, score: 0.05 };

export function overallProgress({ step, fraction }: Progress) {
  const before = STEPS.slice(0, STEPS.indexOf(step)).reduce((sum, s) => sum + SHARE[s], 0);
  return Math.round(100 * (before + SHARE[step] * fraction));
}
