import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import { speedFor, TEMPOS, tempoName, tempoRange } from '@/core/score/tempo';
import { Choice } from '@/design-system/components/forms/Choice/Choice';
import { SliderRow } from '@/design-system/components/forms/SliderRow/SliderRow';
import { useT } from '@/i18n/useT';

/** How fast the song plays: by tempo name, or one beat a minute at a time. The pitch stays the same. */
export function SpeedPanel() {
  const t = useT();
  const { changeSettings } = useProjectStore();
  const { project, score } = useOpenProject();
  const { speed = 1 } = project.settings;
  const { own, least, most } = tempoRange(score.bpm);
  const bpm = speed === 1 ? own : Math.round(score.bpm * speed);
  const change = (value: number) => changeSettings({ speed: speedFor(value, score.bpm) });

  const presets = TEMPOS.filter((tempo) => tempo.bpm >= least && tempo.bpm <= most && tempo.bpm !== own);
  const options = [
    { value: 'original', label: t('speed.original', { bpm: own }) },
    ...presets.map((tempo) => ({
      value: tempo.name,
      label: t('speed.preset', { name: t(`tempo.${tempo.name}`), bpm: tempo.bpm }),
    })),
  ];
  const chosen = speed === 1 ? 'original' : (presets.find((tempo) => tempo.bpm === bpm)?.name ?? '');
  return (
    <section className="panel">
      <h2>{t('speed.title')}</h2>
      <p>{t('speed.hint')}</p>
      <output aria-live="off">
        <strong>{t(`tempo.${tempoName(bpm)}`)}</strong> {t('speed.bpm', { bpm })}
      </output>
      <SliderRow
        label={t('speed.title')}
        valueText={t('speed.value', { name: t(`tempo.${tempoName(bpm)}`), bpm })}
        less={t('speed.slower')}
        more={t('speed.faster')}
        min={least}
        max={most}
        step={1}
        value={bpm}
        onChange={change}
      />
      <Choice
        label={t('speed.presets')}
        layout="list"
        options={options}
        value={chosen}
        onChange={(value) => change(presets.find((tempo) => tempo.name === value)?.bpm ?? own)}
      />
    </section>
  );
}
