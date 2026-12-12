import { useState } from 'react';
import { scorePdf } from '@/app/pages/review/scorePdf';
import { useOpenProject } from '@/core/project/projectStore';
import { Button } from '@/design-system/components/actions/Button/Button';
import { keyName, useT } from '@/i18n/useT';
import { download } from '@/shared/download';
import { fileSlug } from '@/shared/format';
import './ScoreExports.css';

const MUSICXML_TYPE = 'application/vnd.recordare.musicxml+xml';

export function ScoreExports() {
  const t = useT();
  const { project, score, musicXml, fromSheet } = useOpenProject();
  const { title, settings } = project;
  const [pdf, setPdf] = useState<'idle' | 'working' | 'failed'>('idle');
  const name = `${fileSlug(title)}-${settings.difficulty.toLowerCase()}`;

  const savePdf = async () => {
    setPdf('working');
    try {
      download(`${name}.pdf`, await scorePdf(musicXml));
      setPdf('idle');
    } catch {
      setPdf('failed');
    }
  };

  return (
    <section className="score-exports" aria-labelledby="score-exports-title">
      <h3 id="score-exports-title">{t('review.download')}</h3>
      <div className="score-exports__row">
        <p>
          <strong>
            {t('score.clef', {
              key: keyName(t, score.key),
              beats: score.meters[0].beats,
              beatType: score.meters[0].beatType,
            })}
          </strong>
          <span>{t(fromSheet ? 'score.asWritten' : 'score.line')}</span>
        </p>
        <div className="actions">
          <Button
            icon="download"
            onClick={() => download(`${name}.musicxml`, new Blob([musicXml], { type: MUSICXML_TYPE }))}
          >
            {t('review.musicXml')}
          </Button>
          <Button appearance="primary" icon="download" disabled={pdf === 'working'} onClick={() => void savePdf()}>
            {t('review.pdf')}
          </Button>
        </div>
      </div>
      {pdf === 'failed' && (
        <p role="alert" className="score-exports__error">
          {t('review.pdfFailed')}
        </p>
      )}
    </section>
  );
}
