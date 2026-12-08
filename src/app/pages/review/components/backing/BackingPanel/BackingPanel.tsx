import { useMemo, useState } from 'react';
import { AudioExports } from '@/app/pages/review/components/backing/AudioExports/AudioExports';
import { AudioPlayer } from '@/app/pages/review/components/backing/AudioPlayer/AudioPlayer';
import { OutputPanel } from '@/app/pages/review/components/layout/OutputPanel/OutputPanel';
import { SourceFile } from '@/app/pages/review/components/layout/SourceFile/SourceFile';
import { lazyTrack } from '@/core/audio/player';
import { SAMPLE_RATE } from '@/core/audio/types';
import { usePlayback } from '@/core/audio/usePlayback';
import { useOpenProject } from '@/core/project/projectStore';
import { Choice } from '@/design-system/components/forms/Choice/Choice';
import { useT } from '@/i18n/useT';

export function BackingPanel() {
  const t = useT();
  const { tracks: recordings, performance } = useOpenProject();
  const { duration } = performance;
  const [listening, setListening] = useState<'original' | 'backing'>('backing');
  const tracks = useMemo(
    () => ({
      original: lazyTrack(SAMPLE_RATE, () => [recordings.original.left, recordings.original.right]),
      backing: lazyTrack(SAMPLE_RATE, () => [recordings.backing.left, recordings.backing.right]),
    }),
    [recordings],
  );
  const playback = usePlayback(tracks, { [listening]: 1 }, duration);
  const isBacking = listening === 'backing';

  return (
    <OutputPanel icon="wave" eyebrow={t('review.output2')} title={t('overview.backing')}>
      <p>{t('review.backingHint')}</p>
      <Choice
        label={t('review.listen')}
        value={listening}
        onChange={setListening}
        options={[
          { value: 'original', label: t('track.original') },
          { value: 'backing', label: t('track.backing') },
        ]}
      />
      <AudioPlayer
        title={t(isBacking ? 'player.stem' : 'track.original')}
        samples={recordings[listening].left}
        playback={playback}
      />
      <SourceFile />
      <AudioExports />
    </OutputPanel>
  );
}
