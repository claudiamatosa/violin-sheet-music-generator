import { FormattedNumber } from 'react-intl';
import type { Step } from '@/core/engine/types';
import { Icon } from '@/design-system/components/icons/Icon/Icon';
import { useT } from '@/i18n/useT';
import { formatTime } from '@/shared/format';
import './ProcessingStep.css';

const TOOLS_MB = 264;

interface ProcessingStepProps {
  step: Step;
  state: 'done' | 'current' | 'waiting';
  /** How far through the current step, from 0 to 1. */
  fraction: number;
  /** Length of the song. */
  seconds: number;
}

export function ProcessingStep({ step, state, fraction, seconds }: ProcessingStepProps) {
  const t = useT();
  const heard = t('processing.songDetail', { done: formatTime(fraction * seconds), total: formatTime(seconds) });
  const detail = {
    tools: t('processing.toolsDetail', { done: Math.round(fraction * TOOLS_MB), total: TOOLS_MB }),
    separate: heard,
    notes: heard,
    score: t('processing.scoreDetail'),
  }[step];
  return (
    <li className={`step step--${state}`} aria-current={state === 'current' ? 'step' : undefined}>
      <Icon name={state} />
      <strong>
        {t(`processing.${step}`)}
        {state === 'current' && <small>{detail}</small>}
      </strong>
      <span>
        {state === 'current' ? (
          <FormattedNumber value={fraction} style="percent" />
        ) : (
          t(state === 'done' ? 'processing.stepDone' : 'processing.stepWaiting')
        )}
      </span>
    </li>
  );
}
