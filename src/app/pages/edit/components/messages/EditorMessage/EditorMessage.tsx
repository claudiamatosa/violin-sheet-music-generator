import type { ScoreEditor } from '@/app/pages/edit/useScoreEditor';
import { Button } from '@/design-system/components/actions/Button/Button';
import { useT } from '@/i18n/useT';
import './EditorMessage.css';

/** Below the score, so it never moves the notes. Says what a change did, or what to do next. */
export function EditorMessage({ editor }: { editor: ScoreEditor }) {
  const t = useT();
  const { draft, message, offersBacking, adjustBacking, stopAdding, undo } = editor;
  const text = message ?? (draft && t(draft.kind === 'note' ? 'message.addNote' : 'message.addRest'));
  return (
    <div role="status">
      {text && (
        <div className="editor-message">
          <p>{text}</p>
          <div className="actions">
            {offersBacking && (
              <Button appearance="primary" onClick={adjustBacking}>
                {t('followScore.adjust')}
              </Button>
            )}
            {message && <Button onClick={undo}>{t('history.undo')}</Button>}
            {draft && <Button onClick={stopAdding}>{t('message.done')}</Button>}
          </div>
        </div>
      )}
    </div>
  );
}
