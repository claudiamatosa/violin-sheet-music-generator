import { useState } from 'react';
import { ResetDialog } from '@/app/components/score/ResetDialog/ResetDialog';
import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import { Button } from '@/design-system/components/actions/Button/Button';
import { EditorTool } from '@/design-system/components/editor/EditorTool/EditorTool';
import { useT } from '@/i18n/useT';
import './ScoreHistory.css';

/** Undo, redo and reset for the difficulty being shown. */
export function ScoreHistory() {
  const t = useT();
  const { undo, redo } = useProjectStore();
  const { changes, canUndo, canRedo, fromSheet } = useOpenProject();
  const [resetting, setResetting] = useState(false);
  return (
    <div className="score-history">
      <p>
        <span>{t('history.label')}</span>
        <strong>
          {changes ? t('history.count', { count: changes }) : t(fromSheet ? 'history.asRead' : 'history.none')}
        </strong>
      </p>
      <EditorTool icon="undo" label={t('history.undo')} disabled={!canUndo} onClick={undo} />
      <EditorTool icon="redo" label={t('history.redo')} disabled={!canRedo} onClick={redo} />
      <Button disabled={!changes} onClick={() => setResetting(true)}>
        {t('history.reset')}
      </Button>
      {resetting && <ResetDialog onClose={() => setResetting(false)} />}
    </div>
  );
}
