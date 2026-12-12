import { useState } from 'react';
import { ResetDialog } from '@/app/components/score/ResetDialog/ResetDialog';
import { useOpenProject } from '@/core/project/projectStore';
import { Button } from '@/design-system/components/actions/Button/Button';
import { useT } from '@/i18n/useT';
import './ScoreChanges.css';

/** How much the difficulty being shown was changed, and a way back to the generated score. Undo is in Edit. */
export function ScoreChanges() {
  const t = useT();
  const { changes, fromSheet } = useOpenProject();
  const [resetting, setResetting] = useState(false);
  return (
    <div className="score-changes">
      <p>
        <span>{t('history.label')}</span>
        <strong>
          {changes ? t('history.count', { count: changes }) : t(fromSheet ? 'history.asRead' : 'history.none')}
        </strong>
      </p>
      <Button disabled={!changes} onClick={() => setResetting(true)}>
        {t('history.reset')}
      </Button>
      {resetting && <ResetDialog onClose={() => setResetting(false)} />}
    </div>
  );
}
