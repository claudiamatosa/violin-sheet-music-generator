import { useMemo, useState } from 'react';
import { SAMPLE_RATE } from '@/core/audio/types';
import { usePlayback } from '@/core/audio/usePlayback';
import { useOpenProject } from '@/core/project/projectStore';
import { Choice } from '@/design-system/components/Choice/Choice';
import { useT } from '@/i18n/useT';
import { AudioExports } from '../AudioExports/AudioExports';
import { AudioPlayer } from '../AudioPlayer/AudioPlayer';
import { OutputPanel } from '../OutputPanel/OutputPanel';
import { SaveForLater } from '../SaveForLater/SaveForLater';
import { SourceFile } from '../SourceFile/SourceFile';

export function BackingPanel() {
  const t = useT();
  const { original, backing, duration } = useOpenProject().project;
  const [listening, setListening] = useState<'original' | 'backing'>('backing');
  const tracks = useMemo(
    () => ({
      original: { channels: [original.left, original.right], sampleRate: SAMPLE_RATE },
      backing: { channels: [backing.left, backing.right], sampleRate: SAMPLE_RATE },
    }),
    [original, backing],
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
        samples={isBacking ? backing.left : original.left}
        playback={playback}
      />
      <SourceFile />
      <AudioExports />
      <SaveForLater />
    </OutputPanel>
  );
}
