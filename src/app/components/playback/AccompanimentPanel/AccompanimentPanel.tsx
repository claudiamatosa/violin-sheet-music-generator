import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import type { Accompaniment } from '@/core/project/types';
import { Choice } from '@/design-system/components/forms/Choice/Choice';
import { useT } from '@/i18n/useT';

const ACCOMPANIMENTS: Accompaniment[] = ['none', 'original', 'backing', 'backing-metronome', 'metronome'];

export function AccompanimentPanel() {
  const t = useT();
  const { changeSettings } = useProjectStore();
  const { settings } = useOpenProject().project;
  return (
    <section className="panel">
      <h2>{t('practice.accompaniment')}</h2>
      <p>{t('practice.accompanimentHint')}</p>
      <Choice
        label={t('practice.accompaniment')}
        layout="list"
        options={ACCOMPANIMENTS.map((value) => ({ value, label: t(`track.${value}`) }))}
        value={settings.accompaniment}
        onChange={(accompaniment) => changeSettings({ accompaniment })}
      />
    </section>
  );
}
