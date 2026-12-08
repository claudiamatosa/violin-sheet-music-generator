import { useState } from 'react';
import { SongNameForm } from '@/app/components/songs/SongNameForm/SongNameForm';
import { useReturnFocus } from '@/app/hooks/useReturnFocus';
import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import { Button } from '@/design-system/components/actions/Button/Button';
import { useT } from '@/i18n/useT';

/** A button for renaming the open song, and the form that replaces the page title while that happens. */
export function useSongRename() {
  const t = useT();
  const { id, title } = useOpenProject().project;
  const { renameSong } = useProjectStore();
  const [renaming, setRenaming] = useState(false);
  const button = useReturnFocus(renaming);
  return {
    renameButton: (
      <Button ref={button} aria-label={t('songs.renameLabel', { title })} onClick={() => setRenaming(true)}>
        {t('songs.rename')}
      </Button>
    ),
    renameForm: renaming ? (
      <SongNameForm
        title={title}
        onCancel={() => setRenaming(false)}
        onSave={(name) => {
          setRenaming(false);
          if (name !== title) void renameSong(id, name);
        }}
      />
    ) : undefined,
  };
}
