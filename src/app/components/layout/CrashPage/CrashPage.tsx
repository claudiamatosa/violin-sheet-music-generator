import { Notice } from '@/design-system/components/feedback/Notice/Notice';
import { useT } from '@/i18n/useT';
import './CrashPage.css';

/** A full reload, because whatever broke may still be in memory. */
export function CrashPage() {
  const t = useT();
  return (
    <main className="crash">
      <Notice
        title={t('failure.failed.title')}
        actions={
          <a className="button button--primary button--default" href="./">
            {t('action.startAgain')}
          </a>
        }
      >
        {t('crash.text')}
      </Notice>
    </main>
  );
}
