import { InfoNote } from '@/design-system/components/feedback/InfoNote/InfoNote';
import { Icon } from '@/design-system/components/icons/Icon/Icon';
import { useT } from '@/i18n/useT';
import './OutputOverview.css';

export function OutputOverview() {
  const t = useT();
  return (
    <aside className="overview" aria-labelledby="overview-title">
      <header>
        <p className="eyebrow">{t('overview.eyebrow')}</p>
        <h2 id="overview-title">{t('overview.title')}</h2>
      </header>
      <section className="panel deliverable">
        <p className="deliverable__marker">
          <span className="tile">
            <Icon name="note" />
          </span>
          01
        </p>
        <h3>{t('overview.score')}</h3>
        <p>{t('overview.scoreText')}</p>
      </section>
      <section className="panel deliverable">
        <p className="deliverable__marker">
          <span className="tile tile--green">
            <Icon name="wave" />
          </span>
          02
        </p>
        <h3>{t('overview.backing')}</h3>
        <p>{t('overview.backingText')}</p>
      </section>
      <InfoNote title={t('overview.note')} heading="h3">
        {t('overview.noteText')}
      </InfoNote>
    </aside>
  );
}
