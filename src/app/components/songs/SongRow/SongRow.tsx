import { useState } from 'react';
import { useIntl } from 'react-intl';
import { DeleteSongDialog } from '@/app/components/songs/DeleteSongDialog/DeleteSongDialog';
import { SongNameForm } from '@/app/components/songs/SongNameForm/SongNameForm';
import { useReturnFocus } from '@/app/hooks/useReturnFocus';
import { songPath } from '@/app/paths';
import type { SavedSong } from '@/core/project/library';
import { useProjectStore } from '@/core/project/projectStore';
import { Button } from '@/design-system/components/actions/Button/Button';
import { ButtonLink } from '@/design-system/components/actions/ButtonLink/ButtonLink';
import { useT } from '@/i18n/useT';
import { daysAgo, formatTime, megabytes } from '@/shared/format';
import './SongRow.css';

interface SongRowProps {
  song: SavedSong;
  /** Where song names come in the page's outline. */
  heading?: 'h2' | 'h3';
}

export function SongRow({ song, heading: Heading = 'h3' }: SongRowProps) {
  const t = useT();
  const intl = useIntl();
  const { renameSong, deleteSong } = useProjectStore();
  const [asking, setAsking] = useState<'name' | 'delete'>();
  const { id, title, duration, changes, changedAt, bytes } = song;

  const renameButton = useReturnFocus(asking === 'name');

  const time = intl.formatTime(changedAt);
  const when =
    { 0: t('songs.today', { time }), 1: t('songs.yesterday', { time }) }[daysAgo(changedAt)] ??
    intl.formatDate(changedAt, { day: 'numeric', month: 'long' });

  if (asking === 'name')
    return (
      <li className="panel song-row song-row--renaming">
        <SongNameForm
          title={title}
          onCancel={() => setAsking(undefined)}
          onSave={(name) => {
            setAsking(undefined);
            if (name !== title) void renameSong(id, name);
          }}
        />
      </li>
    );
  return (
    <li className="panel song-row">
      <div>
        <Heading translate="no">{title}</Heading>
        <p>
          {t('songs.details', {
            length: formatTime(duration),
            changes: changes ? t('history.count', { count: changes }) : t('history.none'),
            when,
            size: megabytes(bytes),
          })}
        </p>
      </div>
      <div className="actions">
        <ButtonLink appearance="primary" to={songPath(id, 'review')} label={t('songs.openLabel', { title })}>
          {t('songs.open')}
        </ButtonLink>
        <Button ref={renameButton} aria-label={t('songs.renameLabel', { title })} onClick={() => setAsking('name')}>
          {t('songs.rename')}
        </Button>
        <Button aria-label={t('songs.deleteLabel', { title })} onClick={() => setAsking('delete')}>
          {t('songs.delete')}
        </Button>
      </div>
      {asking === 'delete' && (
        <DeleteSongDialog
          title={title}
          onCancel={() => setAsking(undefined)}
          onDelete={() => {
            setAsking(undefined);
            void deleteSong(id);
          }}
        />
      )}
    </li>
  );
}
