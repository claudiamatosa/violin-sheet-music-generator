import { useOpenProject } from '@/core/project/projectStore';
import { barStart, clickLength, measureAt, meterAt } from '@/core/score/bars';
import { isNote, VALUES } from '@/core/score/items';
import { spell } from '@/core/score/spelling';
import { TICKS_PER_QUARTER } from '@/core/score/ticks';
import type { Alter, ScoreItem } from '@/core/score/types';
import type { MessageId } from '@/i18n/locales';
import { useT } from '@/i18n/useT';

const NATURALS = [0, 2, 4, 5, 7, 9, 11];
const SIGNS = { '-1': '♭', 0: '', 1: '♯' };

/** Names for pitches, lengths and places in the score. */
export function useItemText() {
  const t = useT();
  const { score } = useOpenProject();

  const pitch = (midi: number, alter?: Alter) => {
    const spelling = spell(midi, score.key.fifths, alter);
    return `${t(`note.${NATURALS[spelling.letter]}` as MessageId)}${SIGNS[spelling.alter]}${spelling.octave}`;
  };
  const length = (item: ScoreItem) => {
    const kind = isNote(item) ? 'length' : 'restLength';
    return VALUES.some(([value]) => value === item.length)
      ? t(`${kind}.${item.length}` as MessageId)
      : t(`${kind}.other`, { beats: item.length / TICKS_PER_QUARTER });
  };
  const beat = (position: number) => {
    const measure = measureAt(score, position);
    return (position - barStart(score, measure)) / clickLength(meterAt(score, measure)) + 1;
  };
  const place = (position: number) =>
    t('panel.place', { measure: measureAt(score, position) + 1, beat: beat(position) });
  const describe = (item: ScoreItem) => {
    const details = { length: length(item), place: place(item.start) };
    return isNote(item)
      ? t('announce.note', { pitch: pitch(item.midi, item.alter), ...details })
      : t('announce.rest', details);
  };
  return { pitch, length, place, describe, beat: (position: number) => t('panel.beat', { beat: beat(position) }) };
}
