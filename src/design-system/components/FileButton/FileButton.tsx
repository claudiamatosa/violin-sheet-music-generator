import { type ReactNode, useId } from 'react';
import { buttonClass, type ButtonLook } from '../Button/buttonLook';
import { Icon } from '../Icon/Icon';
import '../Button/Button.css';
import './FileButton.css';

type FileButtonProps = ButtonLook & { accept: string; onFile: (file: File) => void; children: ReactNode };

/** A file input that looks like a button. */
export function FileButton({ appearance, size, icon, accept, onFile, children }: FileButtonProps) {
  const id = useId();
  return (
    <span className="file-button">
      <input
        id={id}
        type="file"
        accept={accept}
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Clearing lets the same file be chosen again after an error.
          event.target.value = '';
          if (file) onFile(file);
        }}
      />
      <label htmlFor={id} className={buttonClass({ appearance, size })}>
        {icon && <Icon name={icon} />}
        {children}
      </label>
    </span>
  );
}
