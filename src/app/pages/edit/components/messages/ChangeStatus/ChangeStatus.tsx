import { useState } from 'react';
import { ResetDialog } from '@/app/components/score/ResetDialog/ResetDialog';
import { useOpenProject } from '@/core/project/projectStore';
import { Button } from '@/design-system/components/actions/Button/Button';
import { useT } from '@/i18n/useT';
import './ChangeStatus.css';

/** Changes to the chosen difficulty since the score was generated, with a button to remove them. */
export function ChangeStatus() {
  const t = useT();
  const { changes } = useOpenProject();
  const [resetting, setResetting] = useState(false);
  return (
    <div className="change-status">
      <span data-testid="changes">{t('edit.changes', { count: changes })}</span>
      <Button disabled={!changes} onClick={() => setResetting(true)}>
        {t('history.reset')}
      </Button>
      {resetting && <ResetDialog onClose={() => setResetting(false)} />}
    </div>
  );
}
