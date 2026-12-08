import { useState } from 'react';
import { ResetDialog } from '@/app/components/ResetDialog/ResetDialog';
import { useOpenProject } from '@/core/project/projectStore';
import { Badge } from '@/design-system/components/Badge/Badge';
import { Button } from '@/design-system/components/Button/Button';
import { useT } from '@/i18n/useT';

/** How far the score is from the generated one, and the way back to it. */
export function ChangeStatus() {
  const t = useT();
  const { changes } = useOpenProject();
  const [resetting, setResetting] = useState(false);
  return (
    <>
      <Badge testId="changes">{t('edit.changes', { count: changes })}</Badge>
      <Button disabled={!changes} onClick={() => setResetting(true)}>
        {t('history.reset')}
      </Button>
      {resetting && <ResetDialog onClose={() => setResetting(false)} />}
    </>
  );
}
