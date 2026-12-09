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
  const { tracks: recordings, performance, fromSheet } = useOpenProject();
  const { duration } = performance;
  const [listening, setListening] = useState<'original' | 'backing'>('backing');
  const { original, backing } = recordings;
  const tracks = useMemo(
    () => ({
      ...(original && { original: lazyTrack(SAMPLE_RATE, () => [original.left, original.right]) }),
      ...(backing && { backing: lazyTrack(SAMPLE_RATE, () => [backing.left, backing.right]) }),
    }),
    [original, backing],
  );
  const playback = usePlayback(tracks, { [listening]: 1 }, duration);
  const heard = listening === 'original' ? original : backing;

  // Sheet music without a piano part has only the clicks to play along with.
  if (!backing || !heard)
    return (
      <OutputPanel icon="wave" eyebrow={t('review.output2')} title={t('review.metronome')}>
        <p>{t('review.noPiano')}</p>
        <AudioExports />
      </OutputPanel>
    );
  return (
    <OutputPanel icon="wave" eyebrow={t('review.output2')} title={t('overview.backing')}>
      <p>{t(fromSheet ? 'review.pianoHint' : 'review.backingHint')}</p>
      {original && (
        <Choice
          label={t('review.listen')}
          value={listening}
          onChange={setListening}
          options={[
            { value: 'original', label: t('track.original') },
            { value: 'backing', label: t('track.backing') },
          ]}
        />
      )}
      <AudioPlayer
        title={t(listening === 'original' ? 'track.original' : fromSheet ? 'player.piano' : 'player.stem')}
        samples={heard.left}
        playback={playback}
      />
      <SourceFile />
      <AudioExports />
    </OutputPanel>
  );
}
