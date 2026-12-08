import { type ReactNode, useId } from 'react';
import { type ButtonLook, buttonClass } from '@/design-system/components/actions/Button/buttonLook';
import { Icon } from '@/design-system/components/icons/Icon/Icon';
import '@/design-system/components/actions/Button/Button.css';
import './FileButton.css';

type FileButtonProps = ButtonLook & {
  /** Lets another label open the same file window. */
  id?: string;
  accept: string;
  onFile: (file: File) => void;
  children: ReactNode;
};

/** A file input that looks like a button. */
export function FileButton({ id: givenId, appearance, size, icon, accept, onFile, children }: FileButtonProps) {
  const ownId = useId();
  const id = givenId ?? ownId;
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
