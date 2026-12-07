import { useState } from 'react';
import { scorePdf } from '@/app/pages/review/scorePdf';
import { useOpenProject } from '@/core/project/projectStore';
import { Button } from '@/design-system/components/Button/Button';
import { keyName, useT } from '@/i18n/useT';
import { download } from '@/shared/download';
import { fileSlug } from '@/shared/format';
import './ScoreExports.css';

const MUSICXML_TYPE = 'application/vnd.recordare.musicxml+xml';

export function ScoreExports() {
  const t = useT();
  const { project, score, musicXml } = useOpenProject();
  const { title, credit, settings } = project;
  const [pdf, setPdf] = useState<'idle' | 'working' | 'failed'>('idle');
  const name = `${fileSlug(title)}-${settings.difficulty.toLowerCase()}`;

  const savePdf = async () => {
    setPdf('working');
    try {
      const artist = credit?.artist || t('finder.unknownArtist');
      const creditLine = credit && t('review.credit', { artist, licence: credit.licence, url: credit.sourceUrl });
      download(`${name}.pdf`, await scorePdf(musicXml, creditLine));
      setPdf('idle');
    } catch {
      setPdf('failed');
    }
  };

  return (
    <>
      <div className="score-exports">
        <p>
          <strong>{t('score.clef', { key: keyName(t, score.key), beats: score.beatsPerBar })}</strong>
          <span>{t('score.line')}</span>
        </p>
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
      {pdf === 'failed' && (
        <p role="alert" className="score-exports__error">
          {t('review.pdfFailed')}
        </p>
      )}
    </>
  );
}
