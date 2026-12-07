import { ScorePaper } from '@/app/components/ScorePaper/ScorePaper';
import { ScoreView } from '@/app/components/ScoreView/ScoreView';
import { PATHS } from '@/app/paths';
import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import { previewBars } from '@/core/score/score';
import type { Difficulty } from '@/core/score/types';
import { Badge } from '@/design-system/components/Badge/Badge';
import { ButtonLink } from '@/design-system/components/ButtonLink/ButtonLink';
import { Choice } from '@/design-system/components/Choice/Choice';
import { useT } from '@/i18n/useT';
import { formatTime } from '@/shared/format';
import { OutputPanel } from '../OutputPanel/OutputPanel';
import { ScoreExports } from '../ScoreExports/ScoreExports';
import './ScorePanel.css';

const DIFFICULTIES: Difficulty[] = ['Beginner', 'Intermediate', 'Expert'];
const PREVIEW_MEASURES = 8;

export function ScorePanel() {
  const t = useT();
  const { changeSettings } = useProjectStore();
  const { project, score, musicXml } = useOpenProject();
  const { first, last } = previewBars(score, PREVIEW_MEASURES);

  return (
    <OutputPanel
      icon="note"
      eyebrow={t('review.output1')}
      title={t('overview.score')}
      badge={<Badge>{t('review.parts')}</Badge>}
    >
      <div className="difficulty">
        <p>
          <strong>{t('difficulty.label')}</strong>
          <span>{t('difficulty.hint')}</span>
        </p>
        <Choice
          label={t('difficulty.label')}
          options={DIFFICULTIES.map((value) => ({ value, label: t(`difficulty.${value}`) }))}
          value={project.settings.difficulty}
          onChange={(difficulty) => changeSettings({ difficulty })}
        />
      </div>
      <div className="practice-entry">
        <p>
          <strong>{t('review.practice')}</strong>
          <span>{t('review.practiceDetails', { measures: score.measures, time: formatTime(project.duration) })}</span>
        </p>
        <ButtonLink appearance="primary" to={PATHS.practice}>
          {t('review.openScore')} <span aria-hidden="true">→</span>
        </ButtonLink>
      </div>
      <ScorePaper
        title={project.title}
        part={t('score.solo')}
        details={[t('review.preview'), t('review.excerpt', { first, last })]}
      >
        <ScoreView
          musicXml={musicXml}
          firstBar={first}
          lastBar={last}
          label={t('review.previewLabel', { first, last })}
        />
      </ScorePaper>
      <ScoreExports />
    </OutputPanel>
  );
}
