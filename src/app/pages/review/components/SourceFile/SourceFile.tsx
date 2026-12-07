import { useOpenProject } from '@/core/project/projectStore';
import { Icon } from '@/design-system/components/Icon/Icon';
import { useT } from '@/i18n/useT';
import { formatTime } from '@/shared/format';
import './SourceFile.css';

/** Where the song came from, with the credit its licence asks for. */
export function SourceFile() {
  const t = useT();
  const { fileName, credit, duration } = useOpenProject().project;
  return (
    <div className="source-file">
      <Icon name="file" />
      <p>
        <strong translate="no">{fileName}</strong>
        <span>
          {credit ? (
            <>
              <span translate="no">
                {credit.artist || t('finder.unknownArtist')} · <a href={credit.licenceUrl}>{credit.licence}</a>
              </span>
              {' · '}
              <a href={credit.sourceUrl}>{t('review.source')}</a>
            </>
          ) : (
            t('review.sourceFile', { time: formatTime(duration) })
          )}
        </span>
      </p>
    </div>
  );
}
