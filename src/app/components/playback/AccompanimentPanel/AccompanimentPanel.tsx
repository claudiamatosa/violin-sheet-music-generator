import { accompanimentsOf } from '@/core/project/accompaniment';
import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import { Choice } from '@/design-system/components/forms/Choice/Choice';
import { useT } from '@/i18n/useT';

export function AccompanimentPanel() {
  const t = useT();
  const { changeSettings } = useProjectStore();
  const { project } = useOpenProject();
  const { settings } = project;
  return (
    <section className="panel">
      <h2>{t('practice.accompaniment')}</h2>
      <p>{t('practice.accompanimentHint')}</p>
      <Choice
        label={t('practice.accompaniment')}
        layout="list"
        options={accompanimentsOf(project).map((value) => ({ value, label: t(`track.${value}`) }))}
        value={settings.accompaniment}
        onChange={(accompaniment) => changeSettings({ accompaniment })}
      />
    </section>
  );
}
