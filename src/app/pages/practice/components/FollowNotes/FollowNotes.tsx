import { useT } from '@/i18n/useT';
import './FollowNotes.css';

export function FollowNotes({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const t = useT();
  return (
    <section className="follow">
      <header>
        <h2 id="follow-title">{t('practice.follow')}</h2>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="follow-title"
          onClick={() => onChange(!on)}
        >
          {t(on ? 'practice.on' : 'practice.off')}
        </button>
      </header>
      <p>{t('practice.followHint')}</p>
    </section>
  );
}
