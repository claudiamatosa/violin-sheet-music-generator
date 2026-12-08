import { SaveStatus } from '@/app/components/saving/SaveStatus/SaveStatus';
import { ACCEPTED_FILES } from '@/core/project/practiceFile';
import { useProjectStore } from '@/core/project/projectStore';
import { Button } from '@/design-system/components/actions/Button/Button';
import { FileButton } from '@/design-system/components/actions/FileButton/FileButton';
import { useT } from '@/i18n/useT';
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
      <FileButton accept={ACCEPTED_FILES} onFile={(file) => void openFile(file)}>
        {t('file.open')}
      </FileButton>
    </div>
  );
}
