import { EngineError } from '@/processing/engine/types';
import { MAX_SECONDS } from '@/import/songs/openverse';
import { SAMPLE_RATE, type Stereo } from './types';

export async function decodeSong(bytes: ArrayBuffer): Promise<Stereo> {
  let audio: AudioBuffer;
  try {
    audio = await new OfflineAudioContext(2, 1, SAMPLE_RATE).decodeAudioData(bytes);
  } catch (error) {
    throw new EngineError('unreadable', String(error));
  }
  if (audio.duration > MAX_SECONDS) throw new EngineError('too-long');
  const left = audio.getChannelData(0).slice();
  return { left, right: audio.numberOfChannels > 1 ? audio.getChannelData(1).slice() : left.slice() };
}
