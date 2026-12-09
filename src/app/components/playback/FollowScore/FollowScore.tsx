import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import { SwitchPanel } from '@/design-system/components/forms/SwitchPanel/SwitchPanel';
import { useT } from '@/i18n/useT';

/** Offers to rearrange the recordings, once the score no longer runs alongside them. */
export function FollowScore() {
  const t = useT();
  const { changeSettings } = useProjectStore();
  const { project, leavesRecording, fromSheet } = useOpenProject();
  const on = Boolean(project.settings.followScore);
  // Sheet music has no recording: its piano is played from the score, so it always follows it.
  if (!leavesRecording || fromSheet) return null;
  return (
    <SwitchPanel
      title={t('followScore.title')}
      hint={t('followScore.hint')}
      on={on}
      state={t(on ? 'switch.on' : 'switch.off')}
      onChange={(followScore) => changeSettings({ followScore })}
    />
  );
}
