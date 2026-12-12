import { BRIGHTEST, VOLUMES, type Volumes, WARMEST } from '@/core/audio/sound';
import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import { SliderRow } from '@/design-system/components/forms/SliderRow/SliderRow';
import { useT } from '@/i18n/useT';

/** The volume of each sound that is heard, and how warm or bright the violin is. */
export function SoundPanel() {
  const t = useT();
  const { changeSettings } = useProjectStore();
  const { project } = useOpenProject();
  const { accompaniment, volumes, tone = 0 } = project.settings;

  const volume = (sound: keyof Volumes, name: string) => {
    const value = volumes?.[sound] ?? VOLUMES[sound];
    return (
      <SliderRow
        named
        label={t('sound.volume', { sound: name })}
        valueText={t('sound.percent', { value })}
        less={t('sound.quieter', { sound: name })}
        more={t('sound.louder', { sound: name })}
        min={0}
        max={100}
        step={5}
        value={value}
        onChange={(next) => changeSettings({ volumes: { ...volumes, [sound]: next } })}
      />
    );
  };
  const toneName = tone === 0 ? 'sound.natural' : tone < 0 ? 'sound.warm' : 'sound.bright';
  return (
    <section className="panel">
      <h2>{t('sound.title')}</h2>
      <p>{t('sound.hint')}</p>
      {volume('violin', t('sound.violin'))}
      <SliderRow
        named
        label={t('sound.tone')}
        valueText={t(toneName, { steps: Math.abs(tone) })}
        less={t('sound.warmer')}
        more={t('sound.brighter')}
        min={WARMEST}
        max={BRIGHTEST}
        step={1}
        value={tone}
        onChange={(next) => changeSettings({ tone: next })}
      />
      {accompaniment === 'original' && volume('recording', t('track.original'))}
      {accompaniment.startsWith('backing') && volume('recording', t('track.backing'))}
      {accompaniment.endsWith('metronome') && volume('metronome', t('sound.metronome'))}
    </section>
  );
}
