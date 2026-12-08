import { type ReactNode, useEffect, useId, useRef } from 'react';
import { Button } from '@/design-system/components/actions/Button/Button';
import './Dialog.css';

interface DialogProps {
  title: string;
  children: ReactNode;
  /** What confirming and cancelling do, such as "Delete song" and "Keep song". */
  confirm: string;
  cancel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Asks before doing something. Show it to open it. Escape and a click outside cancel. */
export function Dialog({ title, children, confirm, cancel, onConfirm, onCancel }: DialogProps) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current!.showModal(), []);
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: clicking outside is a shortcut; the keyboard has Escape and the button.
    <dialog
      ref={dialog}
      className="dialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      onCancel={onCancel}
      onClick={(event) => {
        if (event.target === dialog.current) onCancel();
      }}
    >
      <div className="dialog__content">
        <h2 id={`${id}-title`}>{title}</h2>
        <p id={`${id}-text`}>{children}</p>
        <div className="actions">
          <Button appearance="primary" onClick={onConfirm}>
            {confirm}
          </Button>
          <Button onClick={onCancel}>{cancel}</Button>
        </div>
      </div>
    </dialog>
  );
}
