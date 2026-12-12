import { useId, useState } from 'react';
import { ACCEPTED_FILES, isAcceptedFile } from '@/core/project/sources';
import { FileButton } from '@/design-system/components/actions/FileButton/FileButton';
import { useT } from '@/i18n/useT';
import wave from './upload-wave.svg';
import './DropZone.css';

export type DropZoneState = 'default' | 'drag-over' | 'wrong-file';

const COPY = {
  default: ['drop.title', 'drop.hint'],
  'drag-over': ['drop.active', 'drop.hint'],
  'wrong-file': ['drop.wrongTitle', 'drop.wrongHint'],
} as const;

export function DropZone({
  onFiles,
  initialState = 'default',
}: {
  /** One file, or several pictures of the pages of a piece. */
  onFiles: (files: File[]) => void;
  initialState?: DropZoneState;
}) {
  const t = useT();
  const id = useId();
  const [state, setState] = useState(initialState);
  const choose = (files: File[]) => {
    if (!files.length) return setState('default');
    const accepted = files.every((file) => isAcceptedFile(file.name));
    setState(accepted ? 'default' : 'wrong-file');
    if (accepted) onFiles(files);
  };
  const [title, text] = COPY[state];
  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: dropping is a shortcut; the button inside does the same from the keyboard.
    <fieldset
      className={`drop-zone drop-zone--${state}`}
      aria-label={t('drop.label')}
      onDragOver={(event) => {
        event.preventDefault();
        setState('drag-over');
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setState('default');
      }}
      onDrop={(event) => {
        event.preventDefault();
        choose([...event.dataTransfer.files]);
      }}
    >
      <label htmlFor={id}>
        <img src={wave} width={331} height={107} alt="" />
      </label>
      <div role={state === 'wrong-file' ? 'alert' : undefined}>
        <h3>{t(title)}</h3>
        <p>{t(text)}</p>
      </div>
      <FileButton
        id={id}
        appearance="primary"
        size="large"
        icon="upload"
        accept={ACCEPTED_FILES}
        onFile={(file) => choose([file])}
        onFiles={choose}
      >
        {t('drop.choose')}
      </FileButton>
    </fieldset>
  );
}
