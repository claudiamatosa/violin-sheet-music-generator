import { SwitchPanel } from '@/design-system/components/forms/SwitchPanel/SwitchPanel';
import { useT } from '@/i18n/useT';

export function FollowNotes({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const t = useT();
  return (
    <SwitchPanel
      title={t('practice.follow')}
      hint={t('practice.followHint')}
      on={on}
      state={t(on ? 'switch.on' : 'switch.off')}
      onChange={onChange}
    />
  );
}
