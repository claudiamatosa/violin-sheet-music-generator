import { DifficultyChoice } from '@/app/components/score/DifficultyChoice/DifficultyChoice';
import { ScoreHistory } from '@/app/components/score/ScoreHistory/ScoreHistory';
import { ScorePaper } from '@/app/components/score/ScorePaper/ScorePaper';
import { expectedHeight } from '@/app/components/score/ScoreView/expectedHeight';
import { ScoreView } from '@/app/components/score/ScoreView/ScoreView';
import { OutputPanel } from '@/app/pages/review/components/layout/OutputPanel/OutputPanel';
import { ScoreExports } from '@/app/pages/review/components/score/ScoreExports/ScoreExports';
import { songPath } from '@/app/paths';
import { useOpenProject } from '@/core/project/projectStore';
import { previewBars } from '@/core/score/score';
import { ButtonLink } from '@/design-system/components/actions/ButtonLink/ButtonLink';
import { Badge } from '@/design-system/components/feedback/Badge/Badge';
import { InfoNote } from '@/design-system/components/feedback/InfoNote/InfoNote';
import { useT } from '@/i18n/useT';
import { formatTime } from '@/shared/format';
import './ScorePanel.css';

const PREVIEW_MEASURES = 8;

export function ScorePanel() {
  const t = useT();
  const { project, score, musicXml, fromSheet } = useOpenProject();
  const { first, last } = previewBars(score, PREVIEW_MEASURES);

  return (
    <OutputPanel
      icon="note"
      eyebrow={t('review.output1')}
      title={t('overview.score')}
      badge={<Badge tone="positive">{t('review.ready')}</Badge>}
    >
      {!fromSheet && (
        <div className="difficulty">
          <p>
            <strong>{t('difficulty.label')}</strong>
            <span>{t('difficulty.hint')}</span>
          </p>
          <DifficultyChoice />
        </div>
      )}
      <div className="practice-entry">
        <p>
          <strong>{t('review.practice')}</strong>
          <span>{t('review.practiceDetails', { measures: score.measures, time: formatTime(project.duration) })}</span>
        </p>
        <span className="practice-entry__edit">
          <ButtonLink to={songPath(project.id, 'edit')}>{t('review.editScore')}</ButtonLink>
        </span>
        <ButtonLink appearance="primary" to={songPath(project.id, 'practice')}>
          {t('review.openScore')} <span aria-hidden="true">→</span>
        </ButtonLink>
      </div>
      {project.shortNotes ? (
        <InfoNote title={t('review.shortNotesTitle')} heading="h3">
          {t('review.shortNotes', { count: project.shortNotes })}
        </InfoNote>
      ) : null}
      <ScoreHistory />
      <ScorePaper
        title={project.title}
        part={t('score.solo')}
        details={[t('review.preview'), t('review.excerpt', { first, last })]}
      >
        <ScoreView
          musicXml={musicXml}
          firstBar={first}
          lastBar={last}
          centred
          expectHeight={(width) => expectedHeight(score, first, last, width)}
          label={t('review.previewLabel', { first, last })}
        />
      </ScorePaper>
      <ScoreExports />
    </OutputPanel>
  );
}
