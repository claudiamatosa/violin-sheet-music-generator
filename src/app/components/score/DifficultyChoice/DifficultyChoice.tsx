import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import { DIFFICULTIES } from '@/core/score/score';
import { Choice } from '@/design-system/components/forms/Choice/Choice';
import { useT } from '@/i18n/useT';

export function DifficultyChoice({ onChange }: { onChange?: () => void }) {
  const t = useT();
  const { changeSettings } = useProjectStore();
  const { difficulty } = useOpenProject().project.settings;
  return (
    <Choice
      label={t('difficulty.label')}
      options={DIFFICULTIES.map((value) => ({ value, label: t(`difficulty.${value}`) }))}
      value={difficulty}
      onChange={(next) => {
        changeSettings({ difficulty: next });
        onChange?.();
      }}
    />
  );
}
