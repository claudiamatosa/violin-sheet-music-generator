import { ScoreHistory } from '@/app/components/score/ScoreHistory/ScoreHistory';
import { ScorePaper } from '@/app/components/score/ScorePaper/ScorePaper';
import { ScoreView } from '@/app/components/score/ScoreView/ScoreView';
import { useOpenProject } from '@/core/project/projectStore';
import { beatAt } from '@/core/score/bars';
import { Badge } from '@/design-system/components/feedback/Badge/Badge';
import { keyName, useT } from '@/i18n/useT';
import { formatTime } from '@/shared/format';
import './ScoreReader.css';

/** The whole score in its own scrolling area. `position` is the written place to highlight, in sixteenths. */
export function ScoreReader({ position, playing }: { position?: number; playing?: boolean }) {
  const t = useT();
  const { project, score, musicXml, performance, fromSheet } = useOpenProject();
  const { title, settings } = project;
  return (
    <section className="panel reader" aria-labelledby="reader-title">
      <header>
        <h2 id="reader-title">{t('score.full')}</h2>
        {!fromSheet && <Badge testId="difficulty">{t(`difficulty.${settings.difficulty}`)}</Badge>}
        <span>{t('score.length', { measures: score.measures, time: formatTime(performance.duration) })}</span>
      </header>
      <ScoreHistory />
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: the keyboard needs to reach an area that scrolls. */}
      <section className="score-viewport" tabIndex={0} aria-label={t('practice.scroll')}>
        <ScorePaper
          title={title}
          part={t('score.soloInKey', { key: keyName(t, score.key) })}
          details={[t('score.titleAndPart', { title }), t('score.allMeasures', { last: score.measures })]}
        >
          <ScoreView
            musicXml={musicXml}
            label={t('practice.scoreLabel', { title })}
            position={position}
            beat={playing && position !== undefined ? beatAt(score, position) : undefined}
          />
        </ScorePaper>
      </section>
    </section>
  );
}
