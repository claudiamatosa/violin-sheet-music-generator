import { FormattedNumber } from 'react-intl';
import { ActivityLog } from '@/app/pages/processing/components/progress/ActivityLog/ActivityLog';
import { ProcessingStep } from '@/app/pages/processing/components/progress/ProcessingStep/ProcessingStep';
import { overallProgress } from '@/app/pages/processing/overallProgress';
import { type LogEntry, type Progress, SHEET_STEPS, STEPS } from '@/core/engine/types';
import { Button } from '@/design-system/components/actions/Button/Button';
import { ProgressBar } from '@/design-system/components/feedback/ProgressBar/ProgressBar';
import { useT } from '@/i18n/useT';
import './ProcessingPanel.css';

interface ProcessingPanelProps {
  details: string;
  progress: Progress;
  /** Length of the song, once known. */
  seconds?: number;
  log: LogEntry[];
  onCancel: () => void;
  /** Made on the processor, without WebGPU. */
  slow?: boolean;
  /** Read from a PDF or pictures, rather than made from a recording. */
  sheet?: boolean;
}

export function ProcessingPanel({
  details,
  progress,
  seconds = 0,
  log,
  onCancel,
  slow = false,
  sheet = false,
}: ProcessingPanelProps) {
  const t = useT();
  const steps: readonly Progress['step'][] = sheet ? SHEET_STEPS : STEPS;
  const current = steps.indexOf(progress.step);
  const percent = overallProgress(progress);
  return (
    <section className="panel processing" aria-labelledby="processing-title">
      <header>
        <h2 id="processing-title">{t(sheet ? 'processing.readTitle' : 'processing.title')}</h2>
        <p translate="no">{details}</p>
      </header>
      <div className="processing__overall">
        <ProgressBar label={t('processing.overall')} percent={percent} />
        <p>
          <span>
            {t(
              sheet
                ? 'processing.readWait'
                : current === 0
                  ? 'processing.firstVisit'
                  : slow
                    ? 'processing.slow'
                    : 'processing.wait',
            )}
          </span>
          <strong>
            <FormattedNumber value={percent / 100} style="percent" />
          </strong>
        </p>
      </div>
      <ol className="processing__steps">
        {steps.map((step, i) => (
          <ProcessingStep
            key={step}
            step={step}
            state={i < current ? 'done' : i === current ? 'current' : 'waiting'}
            fraction={progress.fraction}
            seconds={seconds}
            pages={progress.pages}
          />
        ))}
      </ol>
      <ActivityLog entries={log} />
      <p>{t('processing.keepOpen')}</p>
      <Button onClick={onCancel}>{t('action.cancel')}</Button>
    </section>
  );
}
