import { FormattedNumber } from 'react-intl';
import type { Step } from '@/core/engine/types';
import { Icon } from '@/design-system/components/icons/Icon/Icon';
import { useT } from '@/i18n/useT';
import { formatTime } from '@/shared/format';
import './ProcessingStep.css';

const TOOLS_MB = 264;
const READING_MB = 175;

interface ProcessingStepProps {
  step: Step;
  state: 'done' | 'current' | 'waiting';
  /** How far through the current step, from 0 to 1. */
  fraction: number;
  /** Length of the song. */
  seconds: number;
  /** Pages being read, for sheet music. */
  pages?: number;
}

export function ProcessingStep({ step, state, fraction, seconds, pages }: ProcessingStepProps) {
  const t = useT();
  const heard = t('processing.songDetail', { done: formatTime(fraction * seconds), total: formatTime(seconds) });
  const detail = {
    tools: t('processing.toolsDetail', { done: Math.round(fraction * TOOLS_MB), total: TOOLS_MB }),
    separate: heard,
    notes: heard,
    score: t('processing.scoreDetail'),
    readingTools: t('processing.toolsDetail', { done: Math.round(fraction * READING_MB), total: READING_MB }),
    pages: pages
      ? t('processing.pagesDetail', { done: Math.min(pages, Math.floor(fraction * pages) + 1), total: pages })
      : '',
    reading: '',
    writing: '',
  }[step];
  return (
    <li className={`step step--${state}`} aria-current={state === 'current' ? 'step' : undefined}>
      <Icon name={state} />
      <strong>
        {t(`processing.${step}`)}
        {state === 'current' && detail && <small>{detail}</small>}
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
