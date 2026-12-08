import { Dialog } from '@/design-system/components/feedback/Dialog/Dialog';
import { useT } from '@/i18n/useT';

interface DeleteSongDialogProps {
  title: string;
  onDelete: () => void;
  onCancel: () => void;
}

export function DeleteSongDialog({ title, onDelete, onCancel }: DeleteSongDialogProps) {
  const t = useT();
  return (
    <Dialog
      title={t('songs.deleteTitle', { title })}
      confirm={t('songs.deleteSong')}
      cancel={t('songs.keep')}
      onConfirm={onDelete}
      onCancel={onCancel}
    >
      {t('songs.deleteText')}
    </Dialog>
  );
}
