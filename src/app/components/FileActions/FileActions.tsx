import { useProjectStore } from '@/core/project/projectStore';
import { Button } from '@/design-system/components/Button/Button';
import { FileButton } from '@/design-system/components/FileButton/FileButton';
import { useT } from '@/i18n/useT';
import { SaveStatus } from '../SaveStatus/SaveStatus';
import './FileActions.css';

/** The one place for saving and opening, on every page. Without a song there is only opening. */
export function FileActions({ song, narrow }: { song?: boolean; narrow?: boolean }) {
  const t = useT();
  const { saving, saveFile, openFile } = useProjectStore();
  return (
    <div className="file-actions">
      {song && (
        <>
          <SaveStatus status={saving} />
          <Button onClick={saveFile}>{t(narrow ? 'file.saveShort' : 'file.save')}</Button>
        </>
      )}
      <FileButton accept=".counterpart" onFile={(file) => void openFile(file)}>
        {t('file.open')}
      </FileButton>
    </div>
  );
}
