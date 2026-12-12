import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import { SwitchPanel } from '@/design-system/components/forms/SwitchPanel/SwitchPanel';
import { useT } from '@/i18n/useT';

/** Shows or hides the band behind the beat being played. The score follows either way. */
export function BeatMarkerSwitch() {
  const t = useT();
  const { changeSettings } = useProjectStore();
  const { beatMarker = true } = useOpenProject().project.settings;
  return (
    <SwitchPanel
      title={t('beatMarker.title')}
      hint={t('beatMarker.hint')}
      on={beatMarker}
      state={t(beatMarker ? 'switch.on' : 'switch.off')}
      onChange={(on) => changeSettings({ beatMarker: on })}
    />
  );
}
