import { mixStereo, renderMetronome } from '@/core/audio/render';
import { SAMPLE_RATE, type Stereo } from '@/core/audio/types';
import { encodeWav } from '@/core/audio/wav';
import type { Project } from '@/core/project/types';

export type AudioExport = 'backing' | 'backing-metronome' | 'metronome';

export function audioExport(project: Project, kind: AudioExport): Blob {
  const { backing, grid, duration } = project;
  const clicks = () => renderMetronome(grid, duration, SAMPLE_RATE);
  let track: Stereo = backing;
  if (kind === 'backing-metronome') track = mixStereo(backing, clicks());
  if (kind === 'metronome') {
    const mono = clicks();
    track = { left: mono, right: mono };
  }
  return new Blob([encodeWav(track.left, track.right, SAMPLE_RATE)], { type: 'audio/wav' });
}
