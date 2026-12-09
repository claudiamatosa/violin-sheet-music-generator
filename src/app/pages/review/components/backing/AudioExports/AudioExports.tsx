import { type AudioExport, audioExport } from '@/app/pages/review/audioExport';
import { useOpenProject } from '@/core/project/projectStore';
import { DownloadRow } from '@/design-system/components/actions/DownloadRow/DownloadRow';
import { Badge } from '@/design-system/components/feedback/Badge/Badge';
import { useT } from '@/i18n/useT';
import { download } from '@/shared/download';
import { fileSlug } from '@/shared/format';
import './AudioExports.css';

const TRACKS: AudioExport[] = ['backing', 'backing-metronome', 'metronome'];

export function AudioExports() {
  const t = useT();
  const open = useOpenProject();
  // Without a backing there are only the clicks.
  const tracks = open.project.backing ? TRACKS : TRACKS.filter((track) => track === 'metronome');
  return (
    <div className="audio-exports">
      <header>
        <h3 className="eyebrow">{t('review.exportAudio')}</h3>
        <Badge name>WAV</Badge>
      </header>
      {tracks.map((track, i) => (
        <DownloadRow
          key={track}
          primary={i === 0}
          label={t(`track.${track}`)}
          name={t('track.download', { track: t(`track.${track}`), format: 'WAV' })}
          onClick={() => download(`${fileSlug(open.project.title)}-${track}.wav`, audioExport(open, track))}
        />
      ))}
    </div>
  );
}
