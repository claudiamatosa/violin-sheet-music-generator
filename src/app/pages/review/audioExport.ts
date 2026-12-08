import { mixStereo, renderMetronome } from '@/core/audio/render';
import { SAMPLE_RATE, type Stereo } from '@/core/audio/types';
import { encodeWav } from '@/core/audio/wav';
import type { OpenProject } from '@/core/project/projectStore';

export type AudioExport = 'backing' | 'backing-metronome' | 'metronome';

export function audioExport(
  { performance, tracks }: Pick<OpenProject, 'performance' | 'tracks'>,
  kind: AudioExport,
): Blob {
  const clicks = () => renderMetronome(performance.clicks, performance.duration, SAMPLE_RATE);
  let track: Stereo;
  if (kind === 'metronome') {
    const mono = clicks();
    track = { left: mono, right: mono };
  } else track = kind === 'backing' ? tracks.backing : mixStereo(tracks.backing, clicks());
  return new Blob([encodeWav(track.left, track.right, SAMPLE_RATE)], { type: 'audio/wav' });
}
