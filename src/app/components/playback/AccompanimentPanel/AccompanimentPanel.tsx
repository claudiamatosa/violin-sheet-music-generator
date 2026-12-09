import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import type { Accompaniment } from '@/core/project/types';
import { Choice } from '@/design-system/components/forms/Choice/Choice';
import { useT } from '@/i18n/useT';

const ACCOMPANIMENTS: Accompaniment[] = ['none', 'original', 'backing', 'backing-metronome', 'metronome'];

export function AccompanimentPanel() {
  const t = useT();
  const { changeSettings } = useProjectStore();
  const { project, tracks } = useOpenProject();
  const { settings } = project;
  // Only what the song has: sheet music has no original, and no backing without a piano part.
  const choices = ACCOMPANIMENTS.filter(
    (value) => (value !== 'original' || tracks.original) && (!value.startsWith('backing') || tracks.backing),
  );
  return (
    <section className="panel">
      <h2>{t('practice.accompaniment')}</h2>
      <p>{t('practice.accompanimentHint')}</p>
      <Choice
        label={t('practice.accompaniment')}
        layout="list"
        options={choices.map((value) => ({ value, label: t(`track.${value}`) }))}
        value={settings.accompaniment}
        onChange={(accompaniment) => changeSettings({ accompaniment })}
      />
    </section>
  );
}
